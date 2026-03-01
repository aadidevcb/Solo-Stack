import type { ScrapedSignal } from "./types";

type RedditPost = {
  title: string;
  selftext: string;
  author: string;
  permalink: string;
  subreddit: string;
};

type RedditResponse = {
  data: {
    children: { data: RedditPost }[];
  };
};

const SUBREDDITS = [
  { sub: "entrepreneur", suffix: "problem" },
  { sub: "smallbusiness", suffix: "help" },
  { sub: "startups", suffix: "struggling" },
] as const;

const HEADERS = { "User-Agent": "solostack-research-bot/1.0" };

export async function scrapeReddit(keyword: string): Promise<ScrapedSignal[]> {
  try {
    const urls = SUBREDDITS.map(
      ({ sub, suffix }) =>
        `https://www.reddit.com/r/${sub}/search.json?q=${encodeURIComponent(keyword + " " + suffix)}&sort=new&limit=10`
    );

    const responses = await Promise.all(
      urls.map((url) => fetch(url, { headers: HEADERS }))
    );

    const jsons: RedditResponse[] = await Promise.all(
      responses.map((r) => r.json())
    );

    const signals: ScrapedSignal[] = [];

    for (let i = 0; i < jsons.length; i++) {
      const subreddit = `r/${SUBREDDITS[i].sub}`;
      const posts = jsons[i]?.data?.children ?? [];

      for (const { data: post } of posts) {
        if (
          !post.selftext ||
          post.selftext === "[deleted]" ||
          post.selftext === "[removed]"
        ) {
          continue;
        }

        signals.push({
          company_name: subreddit,
          platform: "reddit",
          raw_text: post.title + " " + post.selftext,
          source_url: "https://reddit.com" + post.permalink,
          author: "u/" + post.author,
          star_rating: 1,
        });
      }
    }

    return signals.slice(0, 15);
  } catch (error) {
    console.error("[scrapeReddit] Error:", error);
    return [];
  }
}
