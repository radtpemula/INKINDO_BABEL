import { TextAlign } from "@tiptap/extension-text-align";

export const CustomTextAlign = TextAlign.extend({
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          textAlign: {
            default: this.options.defaultAlignment,
            parseHTML: (element) => {
              for (const alignment of this.options.alignments) {
                if (element.classList.contains(`text-${alignment}`)) {
                  return alignment;
                }
              }
              const style = element.style?.textAlign;
              if (this.options.alignments.includes(style)) {
                return style;
              }
              return this.options.defaultAlignment;
            },
            renderHTML: (attributes) => {
              if (
                !attributes.textAlign ||
                !this.options.alignments.includes(attributes.textAlign)
              ) {
                return {};
              }
              return { class: `text-${attributes.textAlign}` };
            },
          },
        },
      },
    ];
  },
});
