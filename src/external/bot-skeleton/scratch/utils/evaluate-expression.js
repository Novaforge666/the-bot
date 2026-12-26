const MAX_SOURCE_LENGTH = 5000;
const MAX_TOKENS = 2000;
const MAX_DEPTH = 100;

const MATH_CONSTANTS = {
    E: Math.E,
    LN10: Math.LN10,
    LN2: Math.LN2,
    LOG10E: Math.LOG10E,
    LOG2E: Math.LOG2E,
    PI: Math.PI,
    SQRT1_2: Math.SQRT1_2,
    SQRT2: Math.SQRT2,
};

const MATH_FUNCTIONS = {
    abs: Math.abs,
    acos: Math.acos,
    asin: Math.asin,
    atan: Math.atan,
    atan2: Math.atan2,
    ceil: Math.ceil,
    cos: Math.cos,
    exp: Math.exp,
    floor: Math.floor,
    hypot: Math.hypot,
    log: Math.log,
    log10: Math.log10,
    log2: Math.log2,
    max: Math.max,
    min: Math.min,
    pow: Math.pow,
    round: Math.round,
    sign: Math.sign,
    sin: Math.sin,
    sqrt: Math.sqrt,
    tan: Math.tan,
    trunc: Math.trunc,
};

const MULTI_CHAR_OPERATORS = [
    '>>>=',
    '...',
    '===',
    '!==',
    '>>=',
    '<<=',
    '**=',
    '>>>',
    '>>',
    '<<',
    '**',
    '==',
    '!=',
    '<=',
    '>=',
    '&&',
    '||',
    '??',
    '++',
    '--',
    '+=',
    '-=',
    '*=',
    '/=',
    '%=',
    '&=',
    '|=',
    '^=',
    '=>',
];

const SINGLE_CHAR_OPERATORS = new Set('+-*/%<>=!~?:.,()[]{};'.split(''));
const NUMBER_PATTERN =
    /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?(?:\.[\d_]*)?(?:[eE][+-]?[\d_]+)?|\.\d[\d_]*(?:[eE][+-]?[\d_]+)?)/;
const IDENTIFIER_PATTERN = /^[$_\p{L}][$\p{L}\p{Mn}\p{Mc}\p{Nd}\p{Pc}\u200C\u200D]*/u;

const tokenizeString = (source, start) => {
    const quote = source[start];
    let index = start + 1;

    while (index < source.length) {
        const char = source[index];

        if (char === '\\') {
            index += 2;
            continue;
        }

        if (char === quote) {
            return index + 1;
        }

        if (quote !== '`' && (char === '\n' || char === '\r')) {
            break;
        }

        if (quote === '`' && char === '$' && source[index + 1] === '{') {
            let depth = 1;
            index += 2;

            while (index < source.length && depth > 0) {
                const inner_char = source[index];

                if (inner_char === '\\') {
                    index += 2;
                    continue;
                }

                if (inner_char === '"' || inner_char === "'" || inner_char === '`') {
                    index = tokenizeString(source, index);
                    continue;
                }

                if (inner_char === '{') depth += 1;
                if (inner_char === '}') depth -= 1;
                index += 1;
            }

            if (depth !== 0) break;
            continue;
        }

        index += 1;
    }

    throw new Error('Unterminated string literal');
};

const tokenize = source => {
    const tokens = [];
    let index = 0;

    const push = (type, value) => {
        tokens.push({ type, value });
        if (tokens.length > MAX_TOKENS) {
            throw new Error('Expression has too many tokens');
        }
    };

    while (index < source.length) {
        const char = source[index];

        if (/\s/.test(char)) {
            index += 1;
            continue;
        }

        if (char === '/' && source[index + 1] === '/') {
            index += 2;
            while (index < source.length && source[index] !== '\n') index += 1;
            continue;
        }

        if (char === '/' && source[index + 1] === '*') {
            const end = source.indexOf('*/', index + 2);
            if (end === -1) throw new Error('Unterminated comment');
            index = end + 2;
            continue;
        }

        if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(source[index + 1] || ''))) {
            const match = source.slice(index).match(NUMBER_PATTERN);
            if (!match?.[0]) throw new Error('Invalid number literal');

            index += match[0].length;
            let type = 'number';
            if (source[index] === 'n' && !/[A-Za-z0-9_$]/.test(source[index + 1] || '')) {
                type = 'bigint';
                index += 1;
            }
            push(type, match[0]);
            continue;
        }

        if (char === '"' || char === "'" || char === '`') {
            const end = tokenizeString(source, index);
            push('string', source.slice(index, end));
            index = end;
            continue;
        }

        const identifier_match = source.slice(index).match(IDENTIFIER_PATTERN);
        if (identifier_match) {
            push('identifier', identifier_match[0]);
            index += identifier_match[0].length;
            continue;
        }

        const operator = MULTI_CHAR_OPERATORS.find(candidate => source.startsWith(candidate, index));
        if (operator) {
            push('operator', operator);
            index += operator.length;
            continue;
        }

        if (SINGLE_CHAR_OPERATORS.has(char)) {
            push('operator', char);
            index += 1;
            continue;
        }

        throw new Error(`Unexpected character: ${char}`);
    }

    tokens.push({ type: 'eof', value: '' });
    return tokens;
};

const BINARY_PRECEDENCE = [
    ['??'],
    ['||'],
    ['&&'],
    ['|'],
    ['^'],
    ['&'],
    ['==', '!=', '===', '!=='],
    ['<', '<=', '>', '>=', 'instanceof', 'in'],
    ['<<', '>>', '>>>'],
    ['+', '-'],
    ['*', '/', '%'],
];

const parseTokens = tokens => {
    let position = 0;

    const peek = () => tokens[position];
    const ensureDepth = depth => {
        if (depth > MAX_DEPTH) throw new Error('Expression is nested too deeply');
    };
    const consume = value => {
        if (peek().value === value) {
            position += 1;
            return true;
        }
        return false;
    };
    const expect = value => {
        if (!consume(value)) throw new Error(`Expected ${value}`);
    };
    const isOperator = (...values) => peek().type === 'operator' && values.includes(peek().value);
    const isIdentifier = (...values) =>
        peek().type === 'identifier' && (values.length === 0 || values.includes(peek().value));

    const constant = value => ({ kind: 'constant', value });
    const dynamic = (extra = {}) => ({ kind: 'dynamic', ...extra });

    const combineBinary = (operator, left, right) => {
        if (left.kind !== 'constant' || right.kind !== 'constant') return dynamic();

        switch (operator) {
            case '+':
                return constant(left.value + right.value);
            case '-':
                return constant(left.value - right.value);
            case '*':
                return constant(left.value * right.value);
            case '/':
                return constant(left.value / right.value);
            case '%':
                return constant(left.value % right.value);
            case '&':
                return constant(left.value & right.value);
            case '|':
                return constant(left.value | right.value);
            case '^':
                return constant(left.value ^ right.value);
            case '<<':
                return constant(left.value << right.value);
            case '>>':
                return constant(left.value >> right.value);
            case '>>>':
                return constant(left.value >>> right.value);
            default:
                return dynamic();
        }
    };

    const parseExpression = depth => {
        ensureDepth(depth);
        return parseConditional(depth);
    };

    const parseConditional = depth => {
        const node = parseBinary(0, depth);

        if (!consume('?')) return node;

        const consequent = parseExpression(depth + 1);
        expect(':');
        const alternate = parseConditional(depth + 1);

        if (node.kind === 'constant' && consequent.kind === 'constant' && alternate.kind === 'constant') {
            return node.value ? consequent : alternate;
        }
        return dynamic();
    };

    const parseBinary = (level, depth) => {
        if (level >= BINARY_PRECEDENCE.length) return parseExponent(depth);

        let left = parseBinary(level + 1, depth);

        while (
            (peek().type === 'operator' || peek().type === 'identifier') &&
            BINARY_PRECEDENCE[level].includes(peek().value)
        ) {
            const operator = peek().value;
            position += 1;
            const right = parseBinary(level + 1, depth);
            left = combineBinary(operator, left, right);
        }

        return left;
    };

    const parseExponent = depth => {
        const left = parseUnary(depth);

        if (!consume('**')) return left;

        const right = parseExponent(depth + 1);
        if (left.kind === 'constant' && right.kind === 'constant') {
            return constant(left.value ** right.value);
        }
        return dynamic();
    };

    const parseUnary = depth => {
        ensureDepth(depth);

        if (isOperator('+', '-', '!', '~', '++', '--')) {
            const operator = peek().value;
            position += 1;
            const operand = parseUnary(depth + 1);

            if ((operator === '+' || operator === '-') && operand.kind === 'constant') {
                return constant(operator === '-' ? -operand.value : operand.value);
            }
            return dynamic();
        }

        if (isIdentifier('typeof', 'void', 'delete')) {
            position += 1;
            parseUnary(depth + 1);
            return dynamic();
        }

        if (isIdentifier('new')) {
            position += 1;
            parsePostfix(parsePrimary(depth + 1), depth + 1);
            return dynamic();
        }

        return parsePostfix(parsePrimary(depth), depth);
    };

    const parseArguments = depth => {
        const args = [];

        if (consume(')')) return args;

        for (;;) {
            consume('...');
            args.push(parseExpression(depth + 1));

            if (!consume(',')) break;
            if (consume(')')) return args;
        }

        expect(')');
        return args;
    };

    const parsePostfix = (node, depth) => {
        for (;;) {
            if (consume('.')) {
                if (peek().type !== 'identifier') throw new Error('Expected a property name');

                const property = peek().value;
                position += 1;

                if (node.path) {
                    const path = [...node.path, property];
                    node =
                        path[0] === 'Math' &&
                        path.length === 2 &&
                        Object.prototype.hasOwnProperty.call(MATH_CONSTANTS, property)
                            ? constant(MATH_CONSTANTS[property])
                            : dynamic({ path });
                } else {
                    node = dynamic();
                }
                continue;
            }

            if (consume('[')) {
                parseExpression(depth + 1);
                expect(']');
                node = dynamic();
                continue;
            }

            if (consume('(')) {
                const args = parseArguments(depth + 1);
                const math_function =
                    node.path?.length === 2 && node.path[0] === 'Math' ? node.path[1] : null;

                node =
                    math_function &&
                    Object.prototype.hasOwnProperty.call(MATH_FUNCTIONS, math_function) &&
                    args.every(arg => arg.kind === 'constant')
                        ? constant(MATH_FUNCTIONS[math_function](...args.map(arg => arg.value)))
                        : dynamic();
                continue;
            }

            if (isOperator('++', '--')) {
                position += 1;
                node = dynamic();
                continue;
            }

            if (peek().type === 'string' && peek().value.startsWith('`')) {
                position += 1;
                node = dynamic();
                continue;
            }

            return node;
        }
    };

    const parsePrimary = depth => {
        ensureDepth(depth);
        const token = peek();

        if (token.type === 'number') {
            position += 1;
            const value = Number(token.value.replace(/_/g, ''));
            if (Number.isNaN(value)) throw new Error('Invalid number literal');
            return constant(value);
        }

        if (token.type === 'bigint') {
            position += 1;
            return dynamic();
        }

        if (token.type === 'string') {
            position += 1;
            return dynamic({ isStringLiteral: token.value[0] === '"' || token.value[0] === "'" });
        }

        if (token.type === 'identifier') {
            if (['function', 'class', 'async', 'await', 'yield'].includes(token.value)) {
                throw new Error(`Unsupported keyword: ${token.value}`);
            }

            position += 1;
            if (token.value === 'Infinity') return constant(Infinity);
            if (token.value === 'NaN') return constant(NaN);
            return dynamic({ path: [token.value] });
        }

        if (consume('(')) {
            const node = parseExpression(depth + 1);
            expect(')');
            return node;
        }

        if (consume('[')) {
            while (!consume(']')) {
                if (consume(',')) continue;
                if (consume('...')) parseExpression(depth + 1);
                else parseExpression(depth + 1);

                if (!consume(',')) {
                    expect(']');
                    break;
                }
            }
            return dynamic();
        }

        if (consume('{')) {
            while (!consume('}')) {
                if (consume('...')) {
                    parseExpression(depth + 1);
                } else {
                    const key = peek();
                    let shorthand = false;

                    if (key.type === 'identifier') {
                        shorthand = true;
                        position += 1;
                    } else if (key.type === 'string' || key.type === 'number') {
                        position += 1;
                    } else if (consume('[')) {
                        parseExpression(depth + 1);
                        expect(']');
                    } else {
                        throw new Error('Invalid object literal key');
                    }

                    if (consume(':')) {
                        parseExpression(depth + 1);
                    } else if (!shorthand) {
                        throw new Error('Invalid object literal');
                    }
                }

                if (!consume(',')) {
                    expect('}');
                    break;
                }
            }
            return dynamic();
        }

        throw new Error(`Unexpected token: ${token.value || token.type}`);
    };

    const node = parseExpression(0);
    if (peek().type !== 'eof') {
        throw new Error(`Unexpected trailing token: ${peek().value}`);
    }
    return node;
};

/**
 * Statically classifies a block-generated numeric expression without running it.
 *
 * Constant arithmetic (including a small allowlist of pure `Math` operations)
 * is folded to a number. Other syntactically plausible expressions are
 * reported as dynamic so the Tick Delay validator can defer them to the
 * sandboxed strategy runtime instead of highlighting variables, procedure
 * calls, and Bot API calls as invalid. Malformed input is invalid.
 */
export const parseNumericExpression = value => {
    try {
        if (typeof value !== 'string') return { kind: 'invalid' };

        const source = value.trim();
        if (!source || source.length > MAX_SOURCE_LENGTH) return { kind: 'invalid' };

        const node = parseTokens(tokenize(source));

        if (node.kind === 'constant') {
            return Number.isNaN(node.value) ? { kind: 'invalid' } : { kind: 'constant', value: node.value };
        }
        return node.isStringLiteral ? { kind: 'invalid' } : { kind: 'dynamic' };
    } catch {
        return { kind: 'invalid' };
    }
};

/**
 * Backward-compatible wrapper for the old Tick Delay helper. Unlike the
 * previous implementation, this never executes the supplied expression.
 */
export const evaluateExpression = value => {
    const parsed = parseNumericExpression(value);

    if (parsed.kind === 'constant') return parsed.value;
    return parsed.kind === 'dynamic' ? 'dynamic_input' : 'invalid_input';
};
