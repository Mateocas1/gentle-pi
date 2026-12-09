import { type Static, Type } from "typebox";

/** Maximum number of questions accepted by one questionnaire. */
export const MAX_QUESTIONS = 4;

/** Minimum number of authored options per question. */
export const MIN_OPTIONS = 2;

/** Maximum number of authored options per question. */
export const MAX_OPTIONS = 4;

/** Maximum length of a question header chip. */
export const MAX_HEADER_LENGTH = 16;

/** Maximum length of an authored option label. */
export const MAX_LABEL_LENGTH = 60;

/**
 * Label of the free-text row that the view always appends after the authored
 * options. Authors must not create an option that collides with it.
 */
export const CUSTOM_ROW_LABEL = "Type something.";

const OptionSchema = Type.Object(
	{
		label: Type.String({
			maxLength: MAX_LABEL_LENGTH,
			description: "Option label",
		}),
		description: Type.String({
			description: "One-line explanation under the label",
		}),
		preview: Type.Optional(Type.String({
			description: "Markdown preview beside the focused option; use it when the user must compare rich detail side by side",
		})),
	},
	{ additionalProperties: false },
);

const QuestionSchema = Type.Object(
	{
		question: Type.String({ description: "Question text" }),
		header: Type.String({
			maxLength: MAX_HEADER_LENGTH,
			description: "Short progress header",
		}),
		options: Type.Array(OptionSchema, {
			minItems: MIN_OPTIONS,
			maxItems: MAX_OPTIONS,
		}),
		multiSelect: Type.Optional(Type.Boolean({
			default: false,
			description: "Allow more than one option when the choices are not mutually exclusive",
		})),
	},
	{ additionalProperties: false },
);

/**
 * Typebox parameters for the native `ask_user_question` tool: one to four
 * questions rendered together as a single questionnaire.
 */
export const QuestionParamsSchema = Type.Object(
	{
		questions: Type.Array(QuestionSchema, {
			minItems: 1,
			maxItems: MAX_QUESTIONS,
		}),
	},
	{ additionalProperties: false },
);

/** One authored option as received from the tool call. */
export type OptionData = Static<typeof OptionSchema>;

/** One authored question as received from the tool call. */
export type QuestionData = Static<typeof QuestionSchema>;

/** Validated tool parameters for the questionnaire. */
export type QuestionParams = Static<typeof QuestionParamsSchema>;
