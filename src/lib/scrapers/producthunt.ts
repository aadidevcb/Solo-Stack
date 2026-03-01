import type { ScrapedSignal } from "./types";
import { producthuntMockData } from "./mocks/producthunt-mock";

const NEGATIVE_KEYWORDS = [
  "problem",
  "issue",
  "bug",
  "broken",
  "missing",
  "bad",
  "worst",
  "disappointed",
  "doesn't work",
  "crash",
  "slow",
  "expensive",
  "confusing",
  "useless",
  "terrible",
  "poor",
  "lacking",
  "fails",
  "unreliable",
  "frustrating",
  "annoying",
  "not working",
  "hate",
];

type CommentNode = {
  id: string;
  body: string;
  user: { username: string };
  votes: number;
};

type PostNode = {
  id: string;
  name: string;
  tagline: string;
  slug: string;
  url: string;
  comments: {
    edges: { node: CommentNode }[];
  };
};

type GraphQLResponse = {
  data: {
    posts: {
      edges: { node: PostNode }[];
    };
  };
};

export async function scrapeProductHunt(
  keyword: string
): Promise<ScrapedSignal[]> {
  try {
    if (process.env.USE_MOCK_SCRAPERS === "true") {
      console.log("Using mock ProductHunt data (development mode)");
      return producthuntMockData;
    }

    const token = process.env.PRODUCTHUNT_API_TOKEN;
    if (!token) {
      console.error("[scrapeProductHunt] PRODUCTHUNT_API_TOKEN not set");
      return [];
    }

    const query = `{
      posts(first: 5, order: NEWEST) {
        edges {
          node {
            id
            name
            tagline
            slug
            url
            comments(first: 10) {
              edges {
                node {
                  id
                  body
                  user {
                    username
                  }
                }
              }
            }
          }
        }
      }
    }`;

    const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ query }),
    });

    console.log("[scrapeProductHunt] API response status:", res.status);

    const json = await res.json();
    console.log("[scrapeProductHunt] Raw response:", JSON.stringify(json).slice(0, 500));

    const allPosts = json?.data?.posts?.edges ?? [];
    console.log(`[scrapeProductHunt] Posts found: ${allPosts.length}`);

    // Filter posts matching keyword in name or tagline
    const keywordLower = keyword.toLowerCase();
    let posts = allPosts.filter(({ node }: { node: PostNode }) =>
      (node.name + " " + node.tagline).toLowerCase().includes(keywordLower)
    );
    // If no keyword matches, use all posts
    if (posts.length === 0) {
      posts = allPosts.slice(0, 5);
    }
    console.log(`[scrapeProductHunt] Posts after keyword filter: ${posts.length}`);

    const signals: ScrapedSignal[] = [];

    for (const { node: post } of posts) {
      const comments = post.comments?.edges ?? [];

      for (const { node: comment } of comments) {
        const bodyLower = comment.body.toLowerCase();
        const isNegative = NEGATIVE_KEYWORDS.some((kw) =>
          bodyLower.includes(kw)
        );

        if (!isNegative) {
          continue;
        }

        if (comment.body.length < 50) {
          continue;
        }

        signals.push({
          company_name: post.name,
          platform: "producthunt",
          raw_text: comment.body,
          source_url: post.url,
          author: comment.user?.username || "Anonymous",
          star_rating: 1,
        });
      }
    }

    return signals.slice(0, 10);
  } catch (error) {
    console.error("[scrapeProductHunt] Error:", error);
    return [];
  }
}
