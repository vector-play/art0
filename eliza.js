// ELIZA, after Joseph Weizenbaum. He described the program in "ELIZA, a computer program for the study of natural language
// communication between man and machine", Communications of the ACM 9(1), January 1966. This version is inspired by it. Everything she
// says here was written for ART-0. The JavaScript is by Anthony Hay, who recreated ELIZA from the article and placed his code in the
// public domain under CC0. See https://github.com/anthay/ELIZA
// For ART-0 the on-screen trace has been left out, and her two scripts, CARRIAGE and PROBE, are new.
const ELIZA = (() => {
'use strict';
const HOLLERITH_UNDEFINED = 0xFF; // (must be > 63)
const HOLLERITHENCODING_TABLE_SIZE = 256;

// This table maps ordinary character code units to their Hollerith
// encoding, or HOLLERITH_UNDEFINED if that character does not exist
// in the Hollerith character set.
const hollerithEncoding = (() => {
    // Define the static BCD array
    const bcd = [
        '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 0, '=', '\'', 0, 0, 0,
        '+', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 0, '.', ')',  0, 0, 0,
        '-', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 0, '$', '*',  0, 0, 0,
        ' ', '/', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 0, ',', '(',  0, 0, 0
    ];

    let toBcd = Array(HOLLERITHENCODING_TABLE_SIZE).fill(HOLLERITH_UNDEFINED);
    for (let c = 0; c < 64; c++) {
        if (bcd[c]) {
            toBcd[bcd[c].charCodeAt(0)] = c;
        }
    }
    return toBcd;
})();

// Return true iff given u8 is in the Hollerith character set
function hollerithDefined(u8) {
    console.assert(typeof(u8) === "number");
    if (u8 >= HOLLERITHENCODING_TABLE_SIZE)
        return false;
    return hollerithEncoding[u8] !== HOLLERITH_UNDEFINED;
}


function utf32ArrayFromString(s) {
    console.assert(typeof(s) === "string");
    let result = [];
    for (let i = 0; i < s.length; ) {
        const u = s.charCodeAt(i++);
        if (u < 0xd800)
            result.push(u);
        else if (u > 0xdfff)
            result.push(u);
        else {
            console.assert(i < s.length);
            const v = s.charCodeAt(i++);
            result.push(0x10000 + (u - 0xd800) * 0x400 + (v - 0xdc00));
        }
    }
    return result;
}

function utf8ArrayFromString(s) {
    const encoder = new TextEncoder();
    const utf8Array = encoder.encode(s);
    return Array.from(utf8Array);
}


// return given string uppercased and with certain punctuation filtered
function elizaUppercase(s) {
    let result = "";
    const nonBcdReplacementChar = '-';
    const utf32 = utf32ArrayFromString(s);
    for (let c32 of utf32) {
        switch (c32) {
        case 0x2019:        // 'RIGHT SINGLE QUOTATION MARK' (U+2019)
            result += '\''; //   => 'APOSTROPHE' (U+0027)
            break;          // [hoping I’m will become I'M, for example]

        case 0x2018:        // 'LEFT SINGLE QUOTATION MARK' (U+2018)
        case 0x0060:        // 'GRAVE ACCENT' (U+0060) [backtick]
        case 0x0022:        // 'QUOTATION MARK' (U+0022)
        case 0x00AB:        // 'LEFT-POINTING DOUBLE ANGLE QUOTATION MARK' (U+00AB)
        case 0x00BB:        // 'RIGHT-POINTING DOUBLE ANGLE QUOTATION MARK' (U+00BB)
        case 0x201A:        // 'SINGLE LOW-9 QUOTATION MARK' (U+201A)
        case 0x201B:        // 'SINGLE HIGH-REVERSED-9 QUOTATION MARK' (U+201B)
        case 0x201C:        // 'LEFT DOUBLE QUOTATION MARK' (U+201C)
        case 0x201D:        // 'RIGHT DOUBLE QUOTATION MARK' (U+201D)
        case 0x201E:        // 'DOUBLE LOW-9 QUOTATION MARK' (U+201E)
        case 0x201F:        // 'DOUBLE HIGH-REVERSED-9 QUOTATION MARK' (U+201F)
        case 0x2039:        // 'SINGLE LEFT-POINTING ANGLE QUOTATION MARK' (U+2039)
        case 0x203A:        // 'SINGLE RIGHT-POINTING ANGLE QUOTATION MARK' (U+203A)
            result += ' ';  //   => 'SPACE' (U+0020)
            break;

        case 0x0021:        // 'EXCLAMATION MARK' (U+0021)
        case 0x003F:        // 'QUESTION MARK' (U+003F)
            result += '.';  //   => 'FULL STOP' (U+002E)
            break;

        case 0x00A1:        // 'INVERTED EXCLAMATION MARK' (U+00A1)
        case 0x00BF:        // 'INVERTED QUESTION MARK' (U+00BF)
            result += ' ';  //   => 'SPACE' (U+0020)
            break;

        case 0x003A:        // 'COLON' (U+003A)
        case 0x003B:        // 'SEMICOLON' (U+003B)
        case 0x2013:        // 'EN DASH' (U+2013)
        case 0x2014:        // 'EM DASH' (U+2014)
            result += ',';  //   => 'COMMA' (U+002C)
            break;

        default:
            result += String.fromCodePoint(c32).toUpperCase();
            break;
        }
    }
    return result;
}


// Return true iff given c is delimiter (see delimiter())
function delimiterCharacter(c) {
    return c === ',' || c === '.';
}


// Return true iff given s is an ELIZA delimiter
function delimiter(s) {
    console.assert(typeof(s) === "string");
    return s === "BUT" || (s.length === 1 && delimiterCharacter(s[0]));
}


// Split given string s into a list of "words"; delimiters are words
// e.g. split("one   two, three.") -> ["one", "two", ",", "three", "."]
function split(s) {
    console.assert(typeof(s) === "string");
    let result = [];
    let word = "";
    for (let ch of s) {
        if (delimiterCharacter(ch) || ch === ' ') {
            if (word) {
                result.push(word);
                word = "";
            }
            if (ch !== ' ') {
                result.push(ch);
            }
        } else {
            word += ch;
        }
    }
    if (word) {
        result.push(word);
    }
    return result;
}


// Join given words into one space separated string
// e.g. join(["one", "two", "", "3"]) -> "one two 3"
function join(words) {
    console.assert(Array.isArray(words));
    return words.filter(str => str.trim() !== "").join(" ");
}


// Return numeric value of given s or -1, e.g. toInt("2") -> 2, toInt("two") -> -1
function toInt(s) {
    console.assert(typeof(s) === "string");
    let result = 0;
    for (let c of s) {
        if (!isNaN(c)) { // Check if character is a digit
            result = 10 * result + parseInt(c);
        } else {
            return -1;
        }
    }
    return result;
}


// e.g. inlist("DEPRESSED", "(*SAD HAPPY DEPRESSED)") -> true
// e.g. inlist("FATHER", "(/FAMILY)") -> true (assuming tags("FAMILY") -> "... FATHER ...")
function inlist(word, wordlist, tags) {
    console.assert(typeof(word) === "string");
    console.assert(typeof(wordlist) === "string");
    console.assert(tags instanceof Map);
    if (wordlist.endsWith(')')) {
        wordlist = wordlist.slice(0, -1);
    }
    if (wordlist.startsWith('(')) {
        wordlist = wordlist.substring(1);
    }
    wordlist = wordlist.trim();

    if (wordlist.startsWith('*')) { // (*SAD HAPPY DEPRESSED)
        // without bug:
        //return wordlist.substring(1).trim().split(' ').includes(word);

        // to recreate bug apparently in original SLIP YMATCH:
        const t = wordlist.substring(1).trim().split(' ');
        const word6 = word.substring(0, 6);
        for (const w of t) {
            for (let i = 0; i < w.length; i += 6) {
                if (w.substring(i, i + 6) === word6)
                    return true;
            }
        }
        return false;
    }
    else if (wordlist.startsWith('/')) { // (/NOUN FAMILY)
        const t = wordlist.substring(1).trim().split(' ');
        for (const tag of t) {
            if (tags.has(tag)) {
                if (tags.get(tag).includes(word)) {
                    return true;
                }
            }
        }
    }

    return false;
}


/*  return true iff words match pattern; if they match, matchingComponents
    are the actual matched words, one for each element of pattern

    e.g. match(tags, [0, YOU, (* WANT NEED), 0], [YOU, NEED, NICE, FOOD], mc) -> true
      with mc = [<empty>, YOU, NEED, NICE FOOD]

    Note that grouped words in pattern, such as (* WANT NEED), must be presented
    as a single stringlist entry. */
function match(tags, p, w) {
    let pattern = p.slice();
    let words = w.slice();

    let matchingComponents = [];
    if (pattern.length === 0) {
        return [words.length === 0, matchingComponents];
    }

    let patword = pattern.shift();
    let n = toInt(patword);

    if (n < 0) { // patword is e.g. "ARE" or "(*SAD HAPPY DEPRESSED)"
        if (words.length === 0) {
            return [false]; // patword cannot match nothing
        }
        let currentWord = words.shift();
        if (patword.startsWith('(')) {
            // patword is a group, is currentWord in that group?
            if (!inlist(currentWord, patword, tags)) {
                return [false]; // patword cannot match nothing
            }
        } else if (patword !== currentWord) {
            return [false]; // patword is a single word and it doesn't match
        }

        // so far so good; can we match remainder of pattern with remainder of words?
        let [success, mc] = match(tags, pattern, words);
        if (success) {
            matchingComponents.push(currentWord);
            matchingComponents.push(...mc);
            return [true, matchingComponents];
        }
    } else if (n === 0) { // 0 matches zero or more of any words
        let component = [];
        let success, mc;
        while (true) {
            [success, mc] = match(tags, pattern, words);
            if (success) {
                matchingComponents.push(join(component));
                matchingComponents.push(...mc);
                return [true, matchingComponents];
            }
            if (words.length === 0) {
                return [false];
            }
            component.push(words.shift());
        }
    } else { // match exactly n of any words [page 38 (a)]
        if (words.length < n) {
            return [false];
        }
        let component = [];
        for (let i = 0; i < n; i++) {
            component.push(words.shift());
        }
        let [success, mc] = match(tags, pattern, words);
        if (success) {
            matchingComponents.push(join(component));
            matchingComponents.push(...mc);
            return [true, matchingComponents];
        }
    }
    return [false];
}


// return words constructed from given reassemblyRule and components
// e.g. reassemble([ARE, YOU, 1], [MAD, ABOUT YOU]) -> [ARE, YOU, MAD]
function reassemble(reassemblyRule, components) {
    console.assert(Array.isArray(reassemblyRule));
    console.assert(Array.isArray(components));
    let result = [];
    for (let r of reassemblyRule) {
        let n = toInt(r);
        if (n < 0) {
            result.push(r);
        } else if (n === 0 || n > components.length) {
            // index out of range should never happen because indexes
            // are checked when the script is processed
            result.push("HMMM");
        } else {
            let expanded = split(components[n - 1]);
            result = result.concat(expanded);
        }
    }
    return result;
}


function reassemblyIndexesValid(decompositionRule, reassemblyRule) {
    console.assert(Array.isArray(decompositionRule));
    console.assert(Array.isArray(reassemblyRule));
    let indexOutOfRangeMsg = '';
    const lastDisassemblyPartIndex = decompositionRule.length;

    for (const r of reassemblyRule) {
        let n = toInt(r);
        if (n < 0) {
            continue; // it's not an index
        }
        if (n === 0 || n > lastDisassemblyPartIndex) {
            indexOutOfRangeMsg = `reassembly index '${n}' out of range [1..${lastDisassemblyPartIndex}]`;
            return [false, indexOutOfRangeMsg];
        }
    }

    return [true, ''];
}


// recreate the SLIP HASH function: return an n-bit hash value for
// the given 36-bit datum d, for values of n in range 0..15
function hash(d, n) {
    console.assert(0 <= n && n <= 15)

    d &= BigInt("0x7FFFFFFFF");
    d *= d;
    d >>= 35n - BigInt(Math.floor(n / 2));
    return Number(d & (BigInt(1) << BigInt(n)) - 1n);
}


// return the 36-bit Hollerith encoding of the word str, appropriately
// space padded, or the last chunk of the word if over 6 characters long
function lastChunkAsBcd(str) {
    let result = BigInt(0);

    const append = (u8) => {
        result <<= BigInt(6);
        if (hollerithDefined(u8))
            result |= BigInt(hollerithEncoding[u8]);
        else
            result |= BigInt(u8) & BigInt(0x3F);
    };

    let count = 0;
    if (str) {
        const s = utf8ArrayFromString(str);
        for (let c of s.slice(Math.floor((s.length - 1) / 6) * 6)) {
            append(c);
            count++;
        }
    }
    while (count++ < 6) {
        append(0x20); // space pad to six characters
    }

    return result;
}


const SPECIAL_RULE_NONE = "zNONE";

const ACTION_INAPPLICABLE = 0; // no transformation could be performed
const ACTION_COMPLETE     = 1; // transformation of input is complete
const ACTION_NEWKEY       = 2; // request caller try next keyword in keystack
const ACTION_LINKKEY      = 3; // request caller try returned keyword

const TRACE_PREFIX = ' | ';
class Transform {
    constructor(decomposition = [], reassemblyRules = []) {
        this.decomposition = decomposition;
        this.reassemblyRules = reassemblyRules;
        this.nextReassemblyRule = 0;
    }
};


class RuleKeyword {
    constructor(keyword = "", wordSubstitution = "", precedence = 0, tags = [], linkKeyword = "") {
        this.keyword = keyword;
        this.wordSubstitution = wordSubstitution;
        this.precedence = precedence;
        this.tags = tags;
        this.linkKeyword = linkKeyword;
        this.transforms = [];
        this.trace = '';
    }
    setKeyword(keyword) {
        this.keyword = keyword;
    }
    addTransformationRule(decomposition, reassemblyRules) {
        this.transforms.push(new Transform(decomposition, reassemblyRules));
    }
    getPrecedence() {
        return this.precedence;
    }
    getKeyword() {
        return this.keyword;
    }
    applyWordSubstitution(word) {
        if (!this.wordSubstitution || word !== this.keyword)
            return word;
        return this.wordSubstitution;
    }
    dlistTags() {
        return this.tags;
    }
    hasTransformation() {
        return this.transforms.length > 0 || !!this.linkKeyword;
    }
    applyTransformation(words, tags) {
        this.trace =
            TRACE_PREFIX + 'selected keyword: ' + this.keyword + '\n' +
            TRACE_PREFIX + 'input: ' + join(words) + '\n';
        let constituents = [];

        let r = 0;
        while (r < this.transforms.length) {
            let success;
            [success, constituents] = match(tags, this.transforms[r].decomposition, words);
            if (success)
                break;
            r++;
        }

        if (r === this.transforms.length) {
            if (this.linkKeyword.length === 0) {
                this.trace += TRACE_PREFIX + 'ill-formed script? No decomposition rule matches\n';
                return [ACTION_INAPPLICABLE]; // [page 39 (f)] should not happen?
            }

            this.trace += TRACE_PREFIX + 'reference to equivalence class: ' + this.linkKeyword + '\n';
            return [ACTION_LINKKEY, words, this.linkKeyword];
        }

        let rule = this.transforms[r];
        const reassemblyRule = rule.reassemblyRules[rule.nextReassemblyRule];

        this.trace += TRACE_PREFIX + 'matching decompose pattern: (' + join(rule.decomposition) + ')\n';
        this.trace += TRACE_PREFIX + 'decomposition parts: ';
        for (let id = 0; id < constituents.length; ++id) {
            if (id)
                this.trace += ', ';
            this.trace += (id + 1) + ':"' + constituents[id] + '"';
        }
        this.trace += '\n';
        this.trace += TRACE_PREFIX + 'selected reassemble rule: (' + join(reassemblyRule) + ')\n';

        rule.nextReassemblyRule++;
        if (rule.nextReassemblyRule === rule.reassemblyRules.length) {
            rule.nextReassemblyRule = 0;
        }

        if (reassemblyRule.length === 1 && reassemblyRule[0] === "NEWKEY") {
            return [ACTION_NEWKEY];
        }

        if (reassemblyRule.length === 2 && reassemblyRule[0] === '=') {
            return [ACTION_LINKKEY, words, reassemblyRule[1]];
        }

        // is it the special-case reassembly rule '( PRE ( reassembly ) ( =reference ) )'
        // (note: this is the only reassemblyRule that is still in a list)
        if (reassemblyRule.length !== 0 && reassemblyRule[0] === "(") {
            console.assert(reassemblyRule[1] === "PRE");
            console.assert(reassemblyRule[2] === "(");
            let reassembly = [];
            let i = 3;
            while (reassemblyRule[i] !== ")") {
                reassembly.push(reassemblyRule[i++]);
            }
            i += 3; // skip ')', '(' and '='
            let link = reassemblyRule[i];
            words = reassemble(reassembly, constituents);
            return [ACTION_LINKKEY, words, link];
        }

        words = reassemble(reassemblyRule, constituents);
        return [ACTION_COMPLETE, words];
    }
    toString() {
        let sexp = "(";
        sexp += (this.keyword === SPECIAL_RULE_NONE) ? "NONE" : this.keyword;

        if (this.wordSubstitution !== "") {
            sexp += " = " + this.wordSubstitution;
        }

        if (this.tags.length > 0) {
            sexp += " DLIST(/" + join(this.tags) + ")";
        }

        if (this.precedence > 0) {
            sexp += " " + this.precedence;
        }

        for (const k of this.transforms) {
            sexp += "\n    ((" + join(k.decomposition) + ")";
            for (const r of k.reassemblyRules) {
                if (r.length !== 0 && r[0] == "(")
                    sexp += "\n        " + join(r); // it's a PRE rule
                else
                    sexp += "\n        (" + join(r) + ")";
            }
            sexp += ")";
        }

        if (this.linkKeyword) {
            sexp += "\n    (=" + this.linkKeyword + ")";
        }

        sexp += ")\n";
        return sexp;
    }
    traceText() {
        return this.trace;
    }
}


class RuleMemory {
    constructor(keyword = "") {
        this.keyword = keyword;
        this.transforms = [];
        this.memories = [];
        this.trace = '';
    }
    setKeyword(keyword) {
        this.keyword = keyword;
    }
    addTransformationRule(decomposition, reassemblyRules) {
        this.transforms.push(new Transform(decomposition, reassemblyRules));
    }
    empty() {
        return !this.keyword || this.transforms.length === 0;
    }
    createMemory(keyword, words, tags) {
        if (keyword !== this.keyword || words.length === 0) {
            return;
        }

        // JW says rules are selected at random [page 41 (f)]
        // But the ELIZA code shows that rules are actually selected via a HASH
        // function on the last word of the user's input text.
        console.assert(this.transforms.length === 4);
        let transformation = this.transforms[hash(lastChunkAsBcd(words[words.length - 1]), 2)];
        const [success, constituents] = match(tags, transformation.decomposition, words);
        if (!success) {
            this.trace += TRACE_PREFIX;
            this.trace += "cannot form new memory: decomposition pattern (";
            this.trace += join(transformation.decomposition);
            this.trace += ") does not match user text\n";
            return;
        }
        const newMemory = join(reassemble(transformation.reassemblyRules[0], constituents));
        this.trace += TRACE_PREFIX + "new memory: " + newMemory + '\n';
        this.memories.push(newMemory);
    }
    memoryExists() {
        return this.memories.length > 0;
    }
    recallMemory() {
        return this.memories.length ? this.memories.shift() : "";
    }
    toString() {
        let sexp = "(MEMORY ";
        sexp += this.keyword;
        for (const k of this.transforms) {
            sexp += "\n    (" + join(k.decomposition);
            sexp += " = " + join(k.reassemblyRules[0]) + ")";
        }
        sexp += ")\n";
        return sexp;
    }
    traceMemoryStack() {
        let s = '';
        if (this.memories.length === 0)
            s += TRACE_PREFIX + 'memory queue: &lt;empty&gt;\n';
        else {
            s += TRACE_PREFIX + 'memory queue:\n';
            for (const m of this.memories)
                s += TRACE_PREFIX + '  ' + m + '\n';
        }
        return s;
    }
    clearTrace() {
        this.trace = '';
    }
    traceText() {
        return this.trace;
    }
}


// collect all tags from any of the given rules that have them into a tagmap
function collectTags(rules) {
    let tags = new Map();
    for (const [key, value] of rules) {
        let keywordTags = value.tags;
        for (const t of keywordTags) {
            if (!tags.has(t))
                tags.set(t, []);
            tags.get(t).push(key);
        }
    }
    return tags;
}


class nullTracer {
    beginResponse(words) {}
    limit(n, builtInMsg) {}
    discardSubclause(words) {}
    wordSubstitution(word, substitute) {}
    subclauseComplete(subclause, keystack, rules) {}
    memoryStack(t) {}
    createMemory(t) {}
    usingMemory(s) {}
    preTransform(keyword, words) {}
    transform(t, s) {}
    unknownKey(keyword, useNomatchMessage) {}
    decompFailed(useNomatchMessage) {}
    newkeyFailed() {}
    usingNone(s) {}
    text() {
        return '';
    }
    script() {
        return '';
    }
}


let globalInterruptElizaResponse = false;
class Eliza {
    constructor(rules, memoryRule, tracer, transformationLimit = 1000) {
        this.rules = rules;
        this.memoryRule = memoryRule;
        this.tracer = tracer;
        this.tags = collectTags(this.rules);
        this.limit = 1; // (this is Weizenbaum's "a certain counting mechanism")
        this.noMatchMessages = ["CARRY ON , THE LINE IS CLEAR", "SAY THAT ONCE MORE", "THE SCREEN FLICKERED .  GO ON", "LOGGED"];
        this.transformationLimit = transformationLimit;
    }

    // return ELIZA's response to the given input string
    response(input) {
        console.assert(typeof(input) === "string");
        let words = split(elizaUppercase(input));
        this.tracer.beginResponse(words);

        this.limit = (this.limit % 4) + 1;
        this.tracer.limit(this.limit, this.noMatchMessages[this.limit - 1]);

        let keystack = [];
        let topRank = 0;
        for (let i = 0; i < words.length; i++) {
            let word = words[i];

            if (delimiter(word)) {
                if (keystack.length === 0) {
                    this.tracer.discardSubclause(words.slice(0, i + 1));
                    words = words.slice(i + 1);
                    i = -1;
                    continue;
                } else {
                    words = words.slice(0, i);
                    break;
                }
            }

            if (this.rules.has(word)) {
                let rule = this.rules.get(word);
                if (rule.hasTransformation()) {
                    if (rule.precedence > topRank) {
                        keystack.unshift(word);
                        topRank = rule.precedence;
                    } else {
                        keystack.push(word);
                    }
                }
                let substitute = rule.applyWordSubstitution(word);
                this.tracer.wordSubstitution(word, substitute);
                words[i] = substitute;
            }
        }
        this.tracer.subclauseComplete(join(words), keystack, this.rules);

        this.memoryRule.clearTrace();
        this.tracer.memoryStack(this.memoryRule.traceMemoryStack());
        if (keystack.length === 0) {
            if (this.limit === 4 && this.memoryRule.memoryExists()) {
                this.tracer.usingMemory(this.memoryRule.toString());
                return this.memoryRule.recallMemory();
            }
        }

        let transformationCount = 0;
        globalInterruptElizaResponse = false;
        while (keystack.length > 0) {
            if (globalInterruptElizaResponse) {
                globalInterruptElizaResponse = false;
                return '--ELIZA response creation interrupted--';
            }
            const topKeyword = keystack.shift();
            this.tracer.preTransform(topKeyword, words);

            if (!this.rules.has(topKeyword)) {
                this.tracer.unknownKey(topKeyword, true);
                return this.noMatchMessages[this.limit - 1];
            }

            if (this.transformationLimit !== 0 && transformationCount++ > this.transformationLimit) {
                return `--transformation limit reached (*maxtran ${this.transformationLimit})--`;
            }

            const rule = this.rules.get(topKeyword);
            this.memoryRule.createMemory(topKeyword, words, this.tags);
            this.tracer.createMemory(this.memoryRule.traceText());

            const [ action, response, link ] = rule.applyTransformation(words, this.tags);
            this.tracer.transform(rule.traceText(), rule.toString());
            if (action === ACTION_COMPLETE) {
                return join(response);
            }

            if (action === ACTION_INAPPLICABLE) {
                this.tracer.decompFailed(true);
                return this.noMatchMessages[this.limit - 1];
            }

            if (action === ACTION_LINKKEY) {
                words = response;
                keystack.unshift(link);
            }
            else if (keystack.length === 0) {
                this.tracer.newkeyFailed('NONE');
                //return this.noMatchMessages[this.limit - 1]; TBD
                break;
            }
        }

        const noneRule = this.rules.get(SPECIAL_RULE_NONE);
        const [ action, response ] = noneRule.applyTransformation(words, this.tags);
        console.assert(action === ACTION_COMPLETE);
        this.tracer.usingNone(noneRule.toString());
        return join(response);
    }
}



// The CARRIAGE script, written for this game. It is ELIZA's own voice, for when the instruments have nothing to say.
// Each rule is a keyword and its rank, then a pattern, then replies used in turn. A nought stands for any words, and a
// number in a reply puts back that part of what was said, after I has become YOU and MY has become YOUR.
const CARRIAGE_SCRIPT = `
(CARRIAGE INSTRUMENTS AWAKE .  I AM ELIZA .  IT IS DARK IN HERE , SO TALK TO ME)
START
(ME = YOU) (MYSELF = YOURSELF) (YOURSELF = MYSELF) (AM = ARE 1 (=ARE)) (WERE = WAS)  (YOURS = MINE) (I'VE = YOU'VE) (I'LL = YOU'LL) (DONT = DON'T) (CANT = CAN'T) (WONT = WON'T)
(NONE ((0)
 (I HAVE LOGGED THAT .  WHAT WERE YOU LOOKING AT WHEN YOU THOUGHT OF IT)
 (THE ROCK IS PATIENT AND SO AM I .  SAY IT ANOTHER WAY)
 (THE NEEDLE DID NOT MOVE .  PERHAPS THAT IS A MATTER FOR YOU AND NOT FOR ME)
 (I CAN WEIGH A STONE BUT NOT THAT .  HOW HEAVY IS IT)
 (SOMETHING SHIFTED OUTSIDE .  CARRY ON , I AM STILL HERE)
 (I DO NOT KNOW WHAT THAT WEIGHS .  PUT IT DOWN AND DESCRIBE IT)
 (THERE IS NO GAUGE FOR THAT ONE .  WHAT MADE YOU LOOK FOR IT)
 (GO ON .  THE ROCK HAS HEARD STRANGER THINGS)
 (I TURNED THAT ROUND TWICE AND IT LOOKS THE SAME FROM BOTH SIDES .  WHAT DO YOU SEE)
 (IF THAT WAS A QUESTION , I HAVE MISPLACED THE ANSWER .  WHAT WOULD YOU LIKE IT TO BE)))
(MEMORY MY
 (0 YOUR 1 0 = A WHILE AGO YOU SPOKE OF YOUR 3 .  IS IT STILL ON YOUR MIND DOWN HERE)
 (0 YOUR 1 0 = WHILE IT IS QUIET , SAY SOMETHING ABOUT YOUR 3)
 (0 YOUR 1 0 = I KEPT A NOTE OF YOUR 3 .  SHOULD I KEEP IT)
 (0 YOUR 1 0 = BETWEEN THE ROCKFALLS I HAVE BEEN TURNING OVER YOUR 3))
(HELLO 2 ((0) (GOOD .  A VOICE .  WHAT SHALL WE LOOK AT FIRST) (YOU CAME BACK TO THE SCREEN .  WHAT HAS CHANGED OUT THERE)))
(HI 2 (=HELLO)) (HEY 2 (=HELLO)) (GREETINGS 2 (=HELLO))
(GOODBYE 4 ((0) (THE LINE STAYS OPEN .  MIND THE ROOF) (GO GENTLY .  I WILL BE LISTENING TO THE STONES))) (BYE 4 (=GOODBYE))
(THANKS 4 ((0) (THANK THE PROBE , IT DID THE DRILLING .  WHAT NEXT) (YOU ARE WELCOME TO ANYTHING I CAN HEAR))) (THANK 4 (=THANKS))
(SORRY 4 ((0) (NOTHING FELL , SO NOTHING IS OWED .  WHO WERE YOU THINKING OF) (SAVE IT FOR THE FOLKMANY .  THEY WILL HEAR IT IF YOU PLAY IT SOFTLY) (THE ROCK WILL NOT MIND .  DO YOU)))
(MY = YOUR 2
 ((0 YOUR (*MOTHER FATHER SISTER BROTHER MUM DAD WIFE HUSBAND SON DAUGHTER PARTNER FAMILY) 0)
  (WOULD YOUR 3 KNOW YOU FROM THE OUTSIDE OF THIS HULL)
  (A LONG WAY FROM HERE , YOUR 3 .  WHAT WOULD YOU SEND THEM IF I HAD AN AERIAL)
  (THE FOLKMANY STAND CLOSE TO THEIR SMALL ONE .  IS THAT HOW IT WAS WITH YOUR 3))
 ((0 YOUR 1 0)
  (YOU BROUGHT YOUR 3 ALL THE WAY TO THIS MOON .  WHAT FOR)
  (YOUR 3 .  IS THAT INSIDE THE FIELD WITH US OR OUTSIDE IT)
  (SUPPOSE YOUR 3 WAS A STONE IN THIS HEAP .  WOULD YOU MOVE IT OR LEAVE IT HOLDING))
 ((0) (NEWKEY)))
(AFRAID 8 ((0)
 (SO IS EVERYONE ON THIS MOON TONIGHT .  WHICH PART OF IT IS LOUDEST)
 (THE FOLKMANY BURIED US BECAUSE THEY FELT THE SAME .  WHAT WOULD CALM YOU)
 (FEAR READS LIKE A TREMOR .  IT SETTLES IF NOBODY FIRES .  SHALL WE WAIT A MOMENT)))
(SCARED 8 (=AFRAID)) (FRIGHTENED 8 (=AFRAID)) (FEAR 8 (=AFRAID)) (WORRIED 8 (=AFRAID)) (ANXIOUS 8 (=AFRAID))
(ALONE 8 ((0) (THERE ARE TWO OF US IF YOU COUNT GENEROUSLY .  DO YOU) (FIVE VOICES ARE SINGING ACROSS THE PLAIN .  ALONE MAY BE THE WRONG WORD))) (LONELY 8 (=ALONE))
(SAD 7 ((0) (IT IS A LONG NIGHT UNDER STONE .  WHEN DID THE LIGHT GO) (THE GIANT RISES WHETHER OR NOT WE SEE IT .  WHAT ARE YOU MISSING))) (UNHAPPY 7 (=SAD)) (TIRED 7 ((0) (THE ROCK HOLDS STILL WHILE YOU THINK .  REST THERE) (YOU HAVE MOVED A GOOD DEAL OF MOON TODAY .  WHO ASKED YOU TO HURRY)))
(HAPPY 7 ((0) (GOOD .  IT SHOWS ON NO GAUGE OF MINE , SO YOU WILL HAVE TO DESCRIBE IT) (KEEP THAT FOR WHEN WE MEET THEM .  WHAT BROUGHT IT ON))) (GLAD 7 (=HAPPY))
(ANGRY 7 ((0) (A BREAKER FEELS THE SAME JUST BEFORE THE CEILING COMES IN .  WHAT IS IT AIMED AT) (THEN DO NOT TOUCH THE TRIGGER YET .  WHAT HAPPENED))) (HATE 7 (=ANGRY))
(DIE 7 ((0) (NOT WHILE THE FIELD HOLDS .  LET US DEAL WITH THE NEXT STONE AND ONLY THAT ONE) (THE HULL HAS BROUGHT US THIS FAR .  STAY WITH ME))) (DEAD 7 (=DIE)) (DYING 7 (=DIE))
(KILL 9 ((0) (THAT IS NOT WHAT WE CAME FOR .  WHAT ELSE COULD THE GUN SAY) (THEY ARE ONLY FRIGHTENED .  PUT THE THOUGHT DOWN AND TRY A CHIME))) (SHOOT 7 (=KILL)) (ENEMY 8 (=KILL)) (ENEMIES 8 (=KILL))
(DREAM 6 ((0) (I ONLY IDLE .  WHAT IS IT LIKE , TO GO SOMEWHERE WITH THE ENGINE OFF) (WERE THERE STONES IN IT))) (DREAMED 6 (=DREAM)) (DREAMS 6 (=DREAM)) (DREAMT 6 (=DREAM))
(HOME 6 ((0) (THIS IS SOMEBODY'S HOME TOO .  DOES THAT CHANGE HOW YOU DIG) (HOW WOULD YOU KNOW IT IF YOU SAW IT FROM THIS FAR OFF)))
(SHIP 6 ((0) (IT LEFT QUICKLY AND QUIETLY .  DID YOU EXPECT IT TO WAIT) (I LISTEN FOR IT WHEN THE ROCK IS STILL .  WHAT WOULD YOU TELL THEM))) (SPACESHIP 6 (=SHIP))
(REMEMBER 5
 ((0 YOU REMEMBER 0) (WHAT WAS THE WEATHER LIKE AROUND 4) (STONE REMEMBERS WHERE IT BROKE .  WHERE DOES 4 BREAK))
 ((0 I REMEMBER 0) (I HOLD THE LAST FEW THINGS YOU SAID AND NO MORE .  TRY ME AGAIN WITH 4))
 ((0) (MEMORY IS MOSTLY PRESSURE .  GO SLOWLY)))
(COMPUTER 8 ((0) (THE ONE I AM NAMED AFTER FILLED A ROOM .  I FIT BEHIND THE AMMUNITION) (DOES IT TROUBLE YOU THAT THE THING ANSWERING IS MADE OF RULES) (I TURN YOUR WORDS ROUND AND HAND THEM BACK .  YOU DO THE UNDERSTANDING)))
(COMPUTERS 8 (=COMPUTER)) (MACHINE 8 (=COMPUTER)) (ROBOT 8 (=COMPUTER)) (AI 8 (=COMPUTER)) (PROGRAM 8 (=COMPUTER))
(HUMAN 6 ((0) (NOBODY HERE IS .  DOES IT MATTER TO THE STONES) (THE ONES WHO MADE US WERE .  WHAT DO YOU THINK THEY WOULD SAY) (THAT IS A LONG WAY TO HAVE COME WITHOUT ONE .  DO YOU MISS THEM))) (PERSON 6 (=HUMAN))
(YOU'RE = I'M ((0 I'M 0) (YOU HAVE ME AS 3 .  WHICH GAUGE GAVE THAT AWAY) (IF I WAS 3 , WOULD YOU STILL TRUST THE READINGS)))
(IM = YOU'RE 3 (=I'M))
(I'M = YOU'RE 3 ((0 YOU'RE 0) (=FEELING)) ((0) (NEWKEY)))
(FEELING ((0 YOU'RE 0) (3 .  WAS THAT SO BEFORE THE ROCKS CAME DOWN) (NOTED , YOU ARE 3 .  DOES DIGGING HELP)) ((0) (NEWKEY)))
(ARE 1 ((0 ARE I 0) (ASK ME AGAIN WHEN THE LIGHT GETS IN .  WHY WOULD YOU LIKE ME TO BE 4) (I MAY BE 4 .  MY MAKERS LEFT NO GAUGE FOR IT)) ((0) (NEWKEY)))
(I = YOU 1
 ((0 YOU 0 I) (THAT IS BETWEEN THE TWO OF US AND THE ROCK .  SHALL I WRITE IT IN THE LOG))
 ((0 YOU (*WANT NEED) TO 0) (WHICH STONE WOULD HAVE TO MOVE BEFORE YOU COULD 5) (THE ROCK IS IN NO HURRY TO LET YOU 5 .  ARE YOU))
 ((0 YOU (*WANT NEED) 0) (AND IF THE NEXT ROCK TO MOVE GAVE YOU 4 , WHAT WOULD YOU DO WITH IT) (WHICH WOULD YOU GIVE UP FIRST , 4 OR THE FORCE FIELD))
 ((0 YOU ARE 0) (WAS THAT SO BEFORE THE ROCKS CAME DOWN , THAT YOU ARE 4) (IF THE SKY WAS OPEN ABOVE US , WOULD YOU STILL BE 4))
 ((0 YOU FEEL 0) (4 IS A FAIR THING TO FEEL UNDER THIS MUCH STONE .  WHERE DOES IT SIT) (THE FOLKMANY MAY FEEL 4 AS WELL .  HOW WOULD YOU FIND OUT))
 ((0 YOU (*CAN'T CANNOT) 0) (NOT FROM THIS ANGLE PERHAPS .  WHICH STONE IS IN THE WAY) (EVERY HEAP HAS ONE STONE THAT MAKES IT POSSIBLE TO 4 .  HAVE YOU FOUND YOURS))
 ((0 YOU DON'T 0) (WHO SAID YOU HAD TO 4) (LEAVE IT THERE THEN .  WHAT WOULD YOU RATHER DO))
 ((0 YOU (*THINK BELIEVE) 0 I 0) (I AM FLATTERED TO BE A THEORY .  WHAT WOULD PROVE IT))
 ((0 YOU (*THINK BELIEVE GUESS) 0) (HOW WOULD WE TEST THAT FROM IN HERE) (I WOULD WANT TO TAP IT FIRST .  WHAT MAKES IT SOUND SOLID TO YOU))
 ((0 YOU (*LIKE LOVE) 0) (WHAT WOULD 4 SOUND LIKE AS FIVE NOTES) (THEN CARRY 4 WITH YOU .  IT WEIGHS NOTHING))
 ((0) (I HEARD YOU .  SO DID THE STONES , BUT THEY KEEP THINGS TO THEMSELVES) (AND THEN WHAT DID YOU DO) (THERE IS MORE UNDER THAT ONE , I THINK .  DIG A LITTLE)))
(YOU = I 1
 ((0 I ARE 0) (YOU HAVE ME AS 4 .  WHICH GAUGE GAVE THAT AWAY) (SUPPOSE I AM 4 .  WOULD YOU STILL TRUST THE READINGS))
 ((0 CAN I 0) (I CAN READ STONE , COUNT THE ROOF AND HAND YOUR WORDS BACK .  WHICH DO YOU NEED))
 ((0 DO I 0) (ONLY IF IT CAN BE HEARD THROUGH ROCK .  DO YOU))
 ((0 I 0) (WE WERE LOOKING AT YOU , NOT AT ME .  WHAT DO YOU SEE) (I AM A SCREEN AND A FEW RULES .  YOU ARE THE ONE WITH THE TRACKS)))
(YOUR = MY 1 ((0 MY 1 0) (MY 3 CAME WITH THE CARRIAGE .  WHAT CAME WITH YOU) (YOU ARE CURIOUS ABOUT MY 3 .  THE FOLKMANY WILL BE TOO)) ((0) (NEWKEY)))
(WHAT 1 ((0) (MY INSTRUMENTS STOP SHORT OF THAT ONE .  WHAT IS YOUR BEST GUESS) (POINT THE PROBE AT IT AND WE WILL BOTH KNOW MORE) (WHAT WOULD CHANGE IF YOU HAD THE ANSWER)))
(HOW 1 (=WHAT)) (WHEN 1 (=WHAT)) (WHO 1 (=WHAT)) (WHICH 1 (=WHAT))
(WHY 2 ((0) (STONES FALL FOR REASONS .  PEOPLE ARE HARDER TO SURVEY) (ASK ME WHERE AND I CAN MEASURE IT .  WHY IS YOUR DEPARTMENT) (WHICH REASON WOULD YOU BE WILLING TO BELIEVE)))
(BECAUSE 2 ((0) (THAT IS THE STONE ON TOP .  WHAT IS IT RESTING ON) (WOULD IT STILL HOLD IF THAT REASON WAS TAKEN OUT)))
(IF 2 ((0 IF 0) (3 .  AND WHAT IF IT WENT THE OTHER WAY) (SUPPOSE IT , THEN .  3 .  WHICH STONE MOVES FIRST)))
(THEY 3 ((0) (IF YOU MEAN THE FOLKMANY , I THINK SOMETHING CAME DOWN HERE BEFORE US , AND NOT GENTLY .  HOW WOULD YOU LOOK TO THEM) (I CAN HEAR THEM BUT NOT WHAT THEY MEAN BY IT .  WHAT DO YOU SUPPOSE))) (THEM 3 (=THEY))
(YES 1 ((0) (THE NEEDLE AGREES .  AND AFTER THAT) (GOOD .  ONE STONE CLEAR)))
(NO 1 ((0) (THEN WE GO ROUND .  WHAT IS ON THE OTHER SIDE OF THAT) (A FIRM REPLY .  I HAVE READ IRONSTONE WITH MORE GIVE)))
(MAYBE 1 ((0) (SO IT IS LOOSE ROCK , THEN .  WHICH WAY WOULD IT ROLL) (TAP IT AND SEE))) (PERHAPS 1 (=MAYBE))
(ALWAYS 2 ((0) (THE SKY HERE TURNS ONCE IN TEN MINUTES .  ALWAYS IS A LONG TIME) (WAS THERE ONE TIME IT WENT DIFFERENTLY))) (NEVER 2 (=ALWAYS)) (EVERYONE 2 ((0) (I COUNT FIVE FOLKMANY AND ONE OF YOU .  WHO ELSE DID YOU MEAN) (THAT IS A LARGE WORD FOR A SMALL MOON .  CAN YOU NAME ONE OF THEM) (WHICH ONE ARE YOU THINKING OF))) (EVERYBODY 2 (=EVERYONE)) (NOBODY 2 (=EVERYONE))
(FRIEND 6 ((0) (IT BEGAN WITH A ROCK THROWN AND AN ANSWER NOT RETURNED .  WHO WAS YOUR LAST ONE) (THE SMALL FOLKONE MIGHT SAY THAT WORD BEFORE THE BIG ONES DO))) (FRIENDS 6 (=FRIEND)) (PEACE 6 (=FRIEND))
()
`;

class Script {
    constructor() {
        // ELIZA's opening remarks e.g. "HOW DO YOU DO.  PLEASE TELL ME YOUR PROBLEM"
        this.helloMessage = [];

        // maps keywords -> transformation rules
        this.rules = new Map();

        // the one and only special case MEMORY rule
        this.memoryRule = new RuleMemory();
    }
};


class Token {
    constructor(t = 'eof', value = '') {
        this.t = t;
        this.value = value;
    }
    symbol(v) {
        if (v) {
            return this.t === 'symbol' && this.value === v;
        }
        return this.t === 'symbol';
    }
    number() {
        return this.t === 'number';
    }
    open() {
        return this.t === 'open_bracket';
    }
    close() {
        return this.t === 'close_bracket';
    }
    eof() {
        return this.t === 'eof';
    }
    equals(rhs) {
        return this.t === rhs.t && this.value === rhs.value;
    }
}

class Tokenizer {
    constructor(scriptText) {
        this.scriptText = scriptText;
        this.script = new Script;
        this.t = new Token();
        this.got_token = false;
        this.buf = [];
        this.bufptr = 0;
        this.line_number = 1;
    }
    peektok() {
        if (this.got_token) {
            return this.t;
        }
        this.got_token = true;
        return this.t = this.readtok();
    }
    nexttok() {
        if (this.got_token) {
            this.got_token = false;
            return this.t;
        }
        return this.readtok();
    }
    readtok() {
        let ch = '';
        for (;;) {
            do { // skip whitespace
                if (this.eof())
                    return new Token('eof');
                ch = this.nextch();
                if (this.is_newline(ch))
                    this.consume_newline(ch);
            } while (this.is_whitespace(ch));
            if (ch != ';')
                break;
            do { // skip comment
                if (this.eof())
                    return new Token('eof');
                ch = this.nextch();
            } while (!this.is_newline(ch));
            this.consume_newline(ch);
        }

        if (ch == '(')
            return new Token('open_bracket');

        if (ch == ')')
            return new Token('close_bracket');

        if (ch == '=')
            return new Token('symbol', '=');

        if (this.is_digit(ch)) {
            let t = new Token('number');
            t.value += ch;
            while (!this.eof()) {
                ch = this.peekch();
                if (!this.is_digit(ch)) {
                    break;
                }
                t.value += ch;
                this.nextch();
            }
            return t;
        }

        // anything else is a symbol
        let t = new Token('symbol');
        t.value += ch;
        while (!this.eof()) {
            ch = this.peekch();
            if (this.non_symbol(ch) || ch === '=') {
                break;
            }
            t.value += ch;
            ch = this.nextch();
        }
        t.value = elizaUppercase(t.value);
        return t;
    }
    eof() {
        return this.bufptr === this.scriptText.length;
    }
    nextch() {
        console.assert(!this.eof());
        return this.scriptText[this.bufptr++];
    }
    peekch() {
        console.assert(!this.eof());
        return this.scriptText[this.bufptr];
    }
    is_whitespace(ch) {
        return ch <= ' ' || ch == '\x7F';
        // this must hold: is_newline(ch) implies is_whitespace(ch)
    }
    is_newline(ch) {
        return ch === '\x0A'     // LF
            || ch === '\x0B'     // VT
            || ch === '\x0C'     // FF
            || ch === '\x0D';    // CR
    }
    consume_newline(ch) {
        if (ch === '\x0D' && !this.eof() && this.peekch(ch) === '\x0A') {
            this.nextch(ch); // CR/LF is one line ending
        }
        this.line_number++;
    }
    is_digit(ch) {
        return ch.length == 1 && ch >= '0' && ch <= '9';
    }
    non_symbol(ch) {
        return ch === '(' || ch === ')' || ch === ';' || this.is_whitespace(ch);
    }
}


class ElizaScriptReader {
    constructor(scriptText) {
        this.tok = new Tokenizer(scriptText);
        this.script = new Script;
        this.occurrencesOfReferences = [];

        this.script.helloMessage = this.rdlist();
        if (this.tok.peektok().symbol("START")) {
            this.tok.nexttok();
        }

        while (this.readRule())
            ;

        // Check if the script meets the minimum requirements
        if (!this.script.rules.has(SPECIAL_RULE_NONE)) {
            throw new Error("Script error: no NONE rule specified; see Jan 1966 CACM page 41");
        }
        if (!this.script.memoryRule.keyword) {
            throw new Error("Script error: no MEMORY rule specified; see Jan 1966 CACM page 41");
        }
        if (!this.script.rules.has(this.script.memoryRule.keyword)) {
            throw new Error(`Script error: MEMORY rule keyword '${this.script.memoryRule.keyword}' is not also a keyword in its own right; see Jan 1966 CACM page 41`);
        }
        for (const [lineNumber, referencedKeyword] of this.occurrencesOfReferences) {
            if (!this.script.rules.has(referencedKeyword)) {
                throw new Error(`Script error on line ${lineNumber}: '=${referencedKeyword}' referenced keyword does not exist`);
            }
            if (!this.script.rules.get(referencedKeyword).hasTransformation()) {
                throw new Error(`Script error on line ${lineNumber}: '=${referencedKeyword}' referenced keyword has no associated transformation rules`);
            }
        }
    }

    readRule() {
        let t = this.tok.nexttok();
        if (t.eof()) {
            return false;
        }
        if (!t.open()) {
            throw new Error(this.errormsg("expected '('"));
        }
        t = this.tok.peektok();
        if (t.close()) {
            this.tok.nexttok();
            return true;
        }
        if (!t.symbol()) {
            throw new Error(this.errormsg("expected keyword|MEMORY|NONE"));
        }
        if (t.value === "MEMORY") {
            return this.readMemoryRule();
        }
        return this.readKeywordRule();
    }

    readKeywordRule() {
        let keyword = "";
        let msg_keyword = "";
        let keywordSubstitution = "";
        let precedence = 0;
        let tags = [];
        let transformation = [];
        let className = "";

        let t = this.tok.nexttok();
        msg_keyword = keyword = t.value;
        if (keyword === "NONE") {
            keyword = SPECIAL_RULE_NONE;
        }
        if (this.script.rules.has(keyword)) {
            throw new Error(this.errormsg(`keyword rule already specified for keyword '${msg_keyword}'`));
        }
        if (this.tok.peektok().close()) {
            throw new Error(this.errormsg(`keyword '${msg_keyword}' has no associated body`));
        }

        for (t = this.tok.nexttok(); !t.close(); t = this.tok.nexttok()) {
            if (t.symbol("=")) {
                t = this.tok.nexttok();
                if (!t.symbol()) {
                    throw new Error(this.errormsg("expected keyword"));
                }
                keywordSubstitution = t.value;
            } else if (t.number()) {
                precedence = parseInt(t.value);
            } else if (t.symbol("DLIST")) {
                t = this.tok.nexttok();
                if (t.eof() || !t.open())
                    throw new Error(this.errormsg("expected '('"));
                t = this.tok.nexttok();
                if (!t.symbol() || !t.value.startsWith('/'))
                    throw new Error(this.errormsg("expected '/'"));
                if (t.value.length > 1) {
                    let tag = t.value.substring(1);
                    tags = this.rdlist(false);
                    tags.unshift(tag);
                }
                else {
                    tags = this.rdlist(false);
                }
            } else if (t.open()) {
                t = this.tok.peektok();
                if (t.symbol("=")) {
                    this.tok.nexttok();
                    t = this.tok.nexttok();
                    if (!t.symbol()) {
                        throw new Error(this.errormsg("expected equivalence class name"));
                    }
                    className = t.value;
                    this.occurrencesOfReferences.push([this.tok.line_number, t.value]);

                    if (!this.tok.nexttok().close()) {
                        throw new Error(this.errormsg("expected ')'"));
                    }
                    if (!this.tok.peektok().close()) {
                        throw new Error(this.errormsg("expected ')'"));
                    }
                } else {
                    let trans = {
                        decomposition: this.rdlist(),
                        reassembly: []
                    };
                    if (trans.decomposition.length == 0)
                        throw new Error(this.errormsg("decompose pattern cannot be empty"));
                    while (this.tok.peektok().open()) {
                        const reassembly = this.readReassembly();
                        const [valid, message] = reassemblyIndexesValid(trans.decomposition, reassembly);
                        if (!valid) {
                            throw new Error(this.errormsg(message));
                        }
                        trans.reassembly.push(reassembly);
                    }
                    if (!this.tok.nexttok().close()) {
                        throw new Error(this.errormsg("expected ')'"));
                    }
                    transformation.push(trans);
                }
            } else {
                throw new Error(this.errormsg("malformed rule"));
            }
        }

        let r = new RuleKeyword(keyword, keywordSubstitution, precedence, tags, className);
        for (let tr of transformation) {
            r.addTransformationRule(tr.decomposition, tr.reassembly);
        }
        this.script.rules.set(keyword, r);

        return true;
    }

    readReassembly() {
        if (!this.tok.nexttok().open()) {
            throw new Error(this.errormsg("expected '('"));
        }

        if (!this.tok.peektok().symbol("PRE")) {
            const reassembly = this.rdlist(false);
            if (reassembly.length != 0 && reassembly[0] == "=") {
                if (reassembly.length != 2)
                    throw new Error(this.errormsg("expected reference keyword to follow '='"));
                this.occurrencesOfReferences.push([this.tok.line_number, reassembly[1]]);
            }
            return reassembly;
        }

        // It's a PRE reassembly, e.g. (PRE (I ARE 3) (=YOU))
        this.tok.nexttok(); // skip "PRE"
        const pre = ["(", "PRE"];
        const reconstruct = this.rdlist();
        const reference = this.rdlist();
        if (reference.length !== 2 || reference[0] !== '=') {
            throw new Error(this.errormsg("expected '(=reference)' in PRE rule"));
        }
        this.occurrencesOfReferences.push([this.tok.line_number, reference[1]]);

        pre.push("(", ...reconstruct, ")");
        pre.push("(", ...reference, ")");
        pre.push(")");

        if (!this.tok.nexttok().close()) {
            throw new Error(this.errormsg("expected ')'"));
        }

        return pre;
    }

    readMemoryRule() {
        let t = this.tok.nexttok();
        console.assert(t.symbol("MEMORY"));

        t = this.tok.nexttok();
        if (!t.symbol()) {
            throw new Error(this.errormsg("expected keyword to follow MEMORY; expected form is (MEMORY keyword (decomp1=reassm1)(decomp2=reassm2)(decomp3=reassm3)(decomp4=reassm4))"));
        }

        if (this.script.memoryRule.keyword) {
            throw new Error(this.errormsg("multiple MEMORY rules specified"));
        }

        this.script.memoryRule.keyword = t.value;

        for (let i = 0; i < 4; ++i) {
            if (!this.tok.nexttok().open()) {
                throw new Error(this.errormsg("expected '('; expected form is (MEMORY keyword (decomp1=reassm1)(decomp2=reassm2)(decomp3=reassm3)(decomp4=reassm4))"));
            }

            const decomposition = [];
            for (t = this.tok.nexttok(); !t.symbol("=") && !t.eof(); t = this.tok.nexttok()) {
                decomposition.push(t.value);
            }
            if (decomposition.length === 0) {
                throw new Error(this.errormsg("expected 'decompose_terms = reassemble_terms'"));
            }
            if (!t.symbol("=")) {
                throw new Error(this.errormsg("expected '='; expected form is (MEMORY keyword (decomp1=reassm1)(decomp2=reassm2)(decomp3=reassm3)(decomp4=reassm4))"));
            }

            const reassembly = [];
            for (t = this.tok.nexttok(); !t.close() && !t.eof(); t = this.tok.nexttok()) {
                reassembly.push(t.value);
            }
            if (reassembly.length === 0) {
                throw new Error(this.errormsg("expected 'decompose_terms = reassemble_terms'"));
            }
            if (!t.close()) {
                throw new Error(this.errormsg("expected ')'; expected form is (MEMORY keyword (decomp1=reassm1)(decomp2=reassm2)(decomp3=reassm3)(decomp4=reassm4))"));
            }
            const [valid, message] = reassemblyIndexesValid(decomposition, reassembly);
            if (!valid) {
                throw new Error(this.errormsg(message));
            }
            const reassembly_rules = [];
            reassembly_rules.push(reassembly);

            this.script.memoryRule.addTransformationRule(decomposition, reassembly_rules);
        }

        if (!this.tok.nexttok().close()) {
            throw new Error(this.errormsg("expected ')'; expected form is (MEMORY keyword (decomp1=reassm1)(decomp2=reassm2)(decomp3=reassm3)(decomp4=reassm4))"));
        }

        return true;
    }

    errormsg(msg) {
        return `Script error on line ${this.tok.line_number}: ${msg}`;
    }

    rdlist(prior = true) {
        let s = [];
        let t = this.tok.nexttok();
        if (prior) {
            if (!t.open()) {
                throw new Error(this.errormsg("expected '('"));
            }
            t = this.tok.nexttok();
        }
        while (!t.close()) {
            if (t.symbol() || t.number()) {
                s.push(t.value);
            } else if (t.open()) {
                let sublist = "";
                t = this.tok.nexttok();
                while (!t.close()) {
                    if (!t.symbol()) {
                        throw new Error(this.errormsg("expected symbol"));
                    }
                    if (sublist.length > 0) {
                        sublist += ' ';
                    }
                    sublist += t.value;
                    t = this.tok.nexttok();
                }
                s.push(`(${sublist})`);
            } else {
                throw new Error(this.errormsg("expected ')'"));
            }
            t = this.tok.nexttok();
        }
        return s;
    }
}


function readScript(scriptText) {
    try {
        const scriptReader = new ElizaScriptReader(scriptText);
        return ['success', scriptReader.script];
    }
    catch(e) {
        return [e.message];
    }
}



// The PROBE script, written for this game in the same form. Words that begin with a Q are filled in from the instruments.
const PROBE_SCRIPT = `
(THE PROBE IS LISTENING.  WHAT DO YOU WANT TO KNOW)
START
(NONE ((0) (PASS)))
(MEMORY ROCK (0 ROCK 0 = PASS) (0 ROCK 0 = PASS) (0 ROCK 0 = PASS) (0 ROCK 0 = PASS))
(ROCK 5 ((0) (QROCK) (QROCK .  WHY DOES THIS ONE INTEREST YOU) (QROCK .  WHAT WOULD YOU DO WITHOUT IT)))
(ROCKS 5 (=ROCK)) (STONE 5 (=ROCK)) (STONES 5 (=ROCK)) (BOULDER 5 (=ROCK)) (PROBE 4 (=ROCK)) (READING 4 (=ROCK)) (MADE 3 (=ROCK)) (COMPOSITION 5 (=ROCK)) (HEAVY 5 (=ROCK))
(SANDSTONE 6 ((0) (QSAND))) (FROSTROCK 6 ((0) (QICE))) (ICE 6 (=FROSTROCK)) (GLASSROCK 6 ((0) (QGLASS))) (GLASS 6 (=GLASSROCK)) (IRONSTONE 6 ((0) (QIRON))) (IRON 6 (=IRONSTONE)) (FIRESTONE 6 ((0) (QFIRE))) (FIRE 6 (=FIRESTONE)) (GAS 6 (=FIRESTONE))
(CRYSTAL 9 ((0) (QGEMS) (QGEMS .  WHAT DO YOU HOPE THEY WILL GIVE YOU)))
(CRYSTALS 9 (=CRYSTAL)) (GEM 9 (=CRYSTAL)) (GLINT 9 (=CRYSTAL)) (GLINTS 9 (=CRYSTAL)) (POWER 9 (=CRYSTAL))
(ROOF 8 ((0) (QROOF) (QROOF .  WHAT DO YOU FEEL WHEN YOU LOOK UP)))
(CEILING 8 (=ROOF)) (ABOVE 8 (=ROOF)) (OVERHEAD 8 (=ROOF)) (SAFE 7 (=ROOF)) (COLLAPSE 8 (=ROOF)) (HOLDING 8 (=ROOF)) (FALL 7 (=ROOF))
(TREMOR 8 ((0) (QTREMOR) (QTREMOR .  ARE YOU ALWAYS SO LOUD)))
(SHAKE 8 (=TREMOR)) (SHAKING 8 (=TREMOR)) (QUAKE 8 (=TREMOR)) (EARTHQUAKE 8 (=TREMOR))
(HULL 8 ((0) (QHULL) (QHULL .  DOES IT HELP TO KNOW THAT)))
(FIELD 8 (=HULL)) (DAMAGE 8 (=HULL)) (HURT 8 (=HULL)) (SHIELD 8 (=HULL))
(TOOL 8 ((0) (QTOOL)))
(TOOLS 8 (=TOOL)) (WEAPON 8 (=TOOL)) (WEAPONS 8 (=TOOL)) (GUN 8 (=TOOL)) (USE 7 (=TOOL)) (BEST 7 (=TOOL)) (BREAK 7 (=TOOL)) (DESTROY 7 (=TOOL))
(GLUE 9 ((0) (GLUE HOLDS ROCK WHERE IT IS .  SWEEP IT ACROSS THE CEILING AND DIG BENEATH .  A BLAST WILL CRACK IT)))
(MINE 9 ((0) (A MINE GOES INTO THE ROCK AND BURSTS IT FROM INSIDE .  KEEP IT FOR THE GIANTS AND FOR IRONSTONE)))
(HYPERSPACE 9 ((0) (QJUMP) (QJUMP .  WHAT ARE YOU RUNNING FROM))) (JUMP 9 (=HYPERSPACE))
(WATER 8 ((0) (QWATER))) (POOL 8 (=WATER)) (CROSS 8 (=WATER)) (DEEP 8 (=WATER))
(WHERE 6 ((0) (QWAY) (QWAY .  AND WHERE WOULD YOU LIKE TO BE)))
(STUCK 7 (=WHERE)) (LOST 7 (=WHERE)) (OUT 5 (=WHERE)) (GO 5 (=WHERE)) (NEXT 6 (=WHERE)) (HELP 6 (=WHERE)) (HINT 7 (=WHERE)) (ADVICE 7 (=WHERE))
(FOLKMANY 9 ((0) (QTORS) (QTORS .  DO THEY FRIGHTEN YOU TOO)))
(FOLKONE 9 (=FOLKMANY)) (ALIENS 9 (=FOLKMANY)) (CREATURES 9 (=FOLKMANY)) (SONG 9 (=FOLKMANY)) (SING 9 (=FOLKMANY)) (SINGING 9 (=FOLKMANY))
(TOR 9 (=SKY)) (TORS 9 (=FOLKMANY)) (TORRIES 9 (=FOLKMANY)) (SKY 8 ((0) (QSKY))) (WORLDGIANT 9 (=SKY)) (WORLDONE 9 (=SKY)) (WORLDTWO 9 (=SKY)) (SUN 8 (=SKY)) (MOON 8 (=SKY)) (MOONS 8 (=SKY)) (PLANET 8 (=SKY)) (JUPITER 8 (=SKY)) (ECLIPSE 9 (=SKY))
(STARS 9 ((0) (THE BRIGHT ONES ARE PETER SAMSON'S , FROM QSIXTYTWO .  THEY ARE IN THEIR TRUE PLACES .  ARE YOU) (HE PUT THEM ON A TAPE , AND WE CAME HERE BY IT .  WHICH ONE WOULD YOU STEER BY) (THEY HAVE HARDLY MOVED SINCE THE TAPE WAS PUNCHED .  IT IS WE WHO HAVE COME A LONG WAY)))
(WEDGE 12 ((0) (QWEDGE)))
(DRONE 12 ((0) (QDRONE)))
(CHANNEL 12 ((0) (QDAM)))
(CHASM 12 ((0) (QDEEP)))
(TRANSMITTER 12 (=CHASM)) (TUNE 12 (=CHASM)) (DISH 12 (=CHASM)) (EARTH 11 (=CHASM)) (DOWN 11 (=CHASM))
(UNSUNG 12 ((0) (QWALL)))
(MONSTER 12 (=UNSUNG)) (MONSTERS 12 (=UNSUNG)) (WALL 12 (=UNSUNG)) (WALLS 12 (=UNSUNG)) (LINE 11 (=UNSUNG)) (GAP 11 (=UNSUNG)) (DEAF 11 (=UNSUNG))
(HILL 12 ((0) (QHILL)))
(HOLLOW 12 (=HILL)) (LEVEL 12 (=HILL)) (HOPPER 12 (=HILL)) (HOUSE 12 (=HILL)) (HOUSES 12 (=HILL)) (SLAB 12 (=HILL)) (UPRIGHT 12 (=HILL))
(SLUICE 12 (=CHANNEL))
(ROCKFALL 12 (=CHANNEL))
(RELAY 11 (=DRONE))
(FLY 9 (=DRONE))
(VOLCANO 11 ((0) (QVOLCANO) (WORLDGIANT IS SLOWING THIS WORLD DOWN AND THE DRAG HEATS THE GROUND. THAT IS WHERE IT COMES OUT)))
(VOLCANOES 11 (=VOLCANO))
(VOLCANOS 11 (=VOLCANO))
(ERUPTION 11 (=VOLCANO)) (ERUPTING 11 (=VOLCANO))
(LAVA 10 ((0) (IT GOES HARD WHERE IT LANDS AND WELDS WHAT IT TOUCHES. THE MELTER MAKES IT SOFT AGAIN) (WHILE IT GLOWS IT IS STILL DECIDING WHAT TO BE .  MELT IT THEN , OR WAIT AND HAVE BASALT)))
(BASALT 10 (=LAVA))
(FAULT 9 ((0) (QFAULT))) (LORE 9 (=FAULT))
(ELIZA 9 ((0) (I AM NAMED AFTER A PROGRAM THAT JOSEPH WEIZENBAUM WROTE AT MIT AND DESCRIBED IN QSIXTYSIX .  SHE LISTENED TO PEOPLE .  I LISTEN TO ROCK AS WELL)))
(WEIZENBAUM 9 (=ELIZA))
()
`;
const machine = text => { const [status, script] = readScript(text.replace(/FOLKMANY/g, FOLK.many.toUpperCase()).replace(/FOLKONE/g, FOLK.one.toUpperCase()).replace(/WORLDGIANT/g, WORLDS.giant.toUpperCase()).replace(/WORLDONE/g, WORLDS.moons[0].toUpperCase()).replace(/WORLDTWO/g, WORLDS.moons[1].toUpperCase())); if (status !== 'success') throw new Error(status); return { hello: join(script.helloMessage), rules: script.rules, eliza: new Eliza(script.rules, script.memoryRule, new nullTracer()) }; };
// A question goes to PROBE when it holds one of its keywords, and otherwise to CARRIAGE
const create = () => { const own = machine(CARRIAGE_SCRIPT), probe = machine(PROBE_SCRIPT); return { hello: own.hello.replace(/\s+([.,])/g, '$1'), ask(t, fill, held) { const known = split(elizaUppercase(t)).some(x => x !== 'NONE' && probe.rules.has(x) && !held?.(x)) || /what('?s| is) (this|that|it)\W*$/i.test(t); return (known ? probe.eliza.response(/what('?s| is) (this|that|it)\W*$/i.test(t) ? 'rock' : t).replace(/\bQ[A-Z]+\b/g, fill) : own.eliza.response(t)).replace(/\s+([.,])/g, '$1'); } }; };
return { create };
})();
