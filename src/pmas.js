/*
Language: PMAS Assembly
Author: Sapphire Becker (logicplace.com)
Description: language definition for the Pika Macro ASsembler, used before Epson tools were discovered
Category: assembler
Website: https://github.com/logicplace/PMAS
*/

function source(re) {
  if (!re) return null;
  if (typeof re === "string") return re;

  return re.source;
}

module.exports = function(hljs) {
	const WS = /[ \t]+/;
	const INDENT = /^[ \t]*/;
	const EOL = /(?<!\\)$/;
	const EOL_COMMENT = /(?<!\\)$|(?=[#;])/;
	const IDENT_RE = hljs.UNDERSCORE_IDENT_RE;
	const NUMBER_RE = /(([$@]|\b0x)[\da-f]+|\b0b[01]+|\b\d+d?)/;

	const KEYWORDS = {
		"variable.language": [
			// 8-bit registers
			// ...general purpose
			"a", "b", "h", "l",
			// ...special
			"n", "nn", "f", "flags",
			// 16-bit registers
			// ...general purpose
			"ba", "hl", "x", "y", "x1", "x2",
			// ...special
			"pc", "sp",
			// Index registers
			// ...for general purpose registers
			"i", "xi", "yi",
			// ...for PC
			"v", "u",
		]
	}

	const NUMBER = {
		// Non-immediate numbers
		scope: "number",
		match: NUMBER_RE,
		relevance: 0,
	};

	const STRINGS = [
		{
			scope: "string",
			begin: '"',
			end: '"',
			contains: [hljs.BACKSLASH_ESCAPE],
			relevance: 0,
		},
		{
			scope: "string",
			begin: "'",
			end: "'",
			contains: [hljs.BACKSLASH_ESCAPE],
			relevance: 0,
		},
	]

	const EXPRESSIONS = [];
	EXPRESSIONS.push(
		{
			begin: /\(/,
			beginScope: "punctuation",
			end: /\)/,
			endScope: "punctuation",
			keywords: KEYWORDS,
			contains: EXPRESSIONS,
			relevance: 0,
		},
		{ 
			// Current address substitution, other special symbols
			scope: "built_in",
			match: /\.|__(PMAS|LINE|FILE|RAMBASE)__/,
			relevance: 0,
		},
		{
			scope: "operator",
			match: /<<|>>|[=!]=|[<>]=?|&&|\|\||[-+~!*/%&^|]/,
			relevance: 0,
		},
		NUMBER,
		...STRINGS,
		{
			scope: "symbol",
			match: IDENT_RE,
			relevance: 0
		},
	)

	return {
		name: "PMAS Syntax for S1C88",
		aliases: [ "pmas" ],
		case_insensitive: true,
		keywords: KEYWORDS,
		contains: [
			hljs.COMMENT(";", EOL, { relevance: 0 }),
			hljs.COMMENT("#", EOL, { relevance: 0 }),
			{
				// Macro definition
				begin: [INDENT, /\.(macro|macroicase)/i, WS, IDENT_RE],
				beginScope: {
					2: "meta",
					4: "title.function",
				},
				end: EOL_COMMENT,
				contains: [
					{
						scope: "params",
						match: IDENT_RE,
						relevance: 0,
					},
				]
			},
			{
				// ident only directives
				begin: [INDENT, /\.(ifn?def|unset|undefine|localprefix)/i, WS, IDENT_RE],
				beginScope: {
					2: "meta",
					4: "variable",
				},
				end: EOL_COMMENT,
			},
			{
				// Assignment
				begin: [INDENT, /\.(equ|set|define)(icase)?|\.ram/i, WS, IDENT_RE],
				beginScope: {
					2: "meta",
					4: "variable",
				},
				end: EOL_COMMENT,
				contains: EXPRESSIONS
			},
			{
				begin: [INDENT, /\.option\b/, WS, /(directive|range|base|(far|local)jump|word|fill|ram_base|multipass|symoutput|output_ext)/],
				beginScope: {
					2: "meta",
					4: "built_in",
				},
				end: EOL_COMMENT,
				contains: EXPRESSIONS
			},
			{
				// Directive + expression
				begin: [INDENT, /\.((els?)?if|ifn?string|rept|instruction|org|orgfill|reloc|align|db|dw|ds|printf)\b/i],
				beginScope: {2: "meta"},
				end: EOL_COMMENT,
				contains: EXPRESSIONS
			},
			{
				// Directive + quoted string
				begin: [INDENT, /\.(parse|include|incbin|error|warning)\b/i],
				beginScope: {2: "meta"},
				end: EOL_COMMENT,
				contains: STRINGS
			},
			{
				match: [INDENT, /\.(endm|endr|endif|endreloc|exit|else)\b/],
				scope: {2: "meta"},
			},
			{
				// Commands and labels
				begin: [/(?=.)/, INDENT, hljs.regex.concat("((", IDENT_RE, ")?:)?")],
				beginScope: {3: "symbol"},
				end: EOL_COMMENT,
				contains: [
					// Mnemonics
					{
						begin: [
							// Mnemonics
							/(addc?|asc)[bw]?/, /subc?[bw]?/, "sbc",
							/andb?/, /orb?/, /xorb?/,
							/cmp[bw]?|cmpnw/, "testb", "tst",
							/inc[bw]?/, /dec[bw]?/,
							"mul", "div",
							/notb?/, /negb?/,
							/mov[bwx]?/,
							"ex", "exts", "swap", /xchg[bw]?/,
							/rolc?b?/, /rorc?b?/,
							/s[ah]lb?/, /s[ah]rb?/,
							"pack", "unpack", "sep",
							/push[bwax]?/, "pushax", "pushxxx",
							/pop[bwax]?/, "popax", "popxxx",
							"ret", "reti", "retskip",
							"jdbnz", /call[bw]?/, /jmp[bw]?/,
							/(call|j)(n?[cz][bw]?|n?[os]b?|[gl]e?b?)/,
							"int", "cint",
							"nop", "halt", "stop",
						].map((x) => source(x) + "\\b").join("|"),
						beginScope: "keyword",
						end: EOL_COMMENT,
						contains: [
							...EXPRESSIONS,
							{
								scope: "symbol",
								match: /:[fb]/,
							},
							{
								begin: /\[/,
								beginScope: "operator",
								end: /\]/,
								endScope: "operator",
								keywords: KEYWORDS,
								contains: [
									...EXPRESSIONS,
									{ "scope": "operator", match: ":" },
								],
								relevance: 0,
							},
						],
					},
					// Catch-all to grab macro calls
					{
						begin: IDENT_RE,
						beginScope: "title.function.invoke",
						end: EOL_COMMENT,
						contains: EXPRESSIONS,
						relevance: 0
					},
				],
				relevance: 0
			},
		]
	};
}
