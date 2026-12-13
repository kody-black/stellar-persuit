import SensitiveWordTool from "sensitive-word-tool";

const filter = new SensitiveWordTool({ useDefaultWords: true });
export const sensitive = (name) => filter.verify(name);
