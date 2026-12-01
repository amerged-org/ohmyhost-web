export const privateStudyPath = "/blog/vibe-coding-2027-evidence-and-outlook";
export const privateArticleKey = "dec23-study-article-ded211d2.md";
export const privatePdfKey = "vibe-coding-study-2027.pdf";

export const articleFixture = `# A private publication fixture

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · December 23, 2026

This synthetic sentence exercises delivery from the private store.

[Download the PDF](https://ohmyho.st/research/vibe-coding-study-2027.pdf).

<!-- publish-at: 2026-12-23T17:15:00Z -->
[Read the commentary](https://medium.com/p/383e2acdd3b4).
<!-- end-publish-at -->
`;

export class PrivateStudyFixture {
  readonly calls: Array<[string, string]> = [];

  constructor(
    private readonly markdown: string | null = articleFixture,
    private readonly pdf: Uint8Array | null = null,
  ) {}

  get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
  get(key: string, type: "text"): Promise<string | null>;
  async get(key: string, type: "arrayBuffer" | "text") {
    this.calls.push([key, type]);
    if (key === privateArticleKey && type === "text") return this.markdown;
    if (key === privatePdfKey && type === "arrayBuffer" && this.pdf)
      return Uint8Array.from(this.pdf).buffer;
    return null;
  }
}
