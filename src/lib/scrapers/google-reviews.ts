import type { ScrapedSignal } from "./types";

type PlaceResult = {
  place_id: string;
  name: string;
};

type Review = {
  text: string;
  author_name: string;
  rating: number;
  relative_time_description: string;
};

type TextSearchResponse = {
  results: PlaceResult[];
  status: string;
  error_message?: string;
};

type DetailsResponse = {
  result: {
    name: string;
    reviews: Review[];
  };
  status: string;
  error_message?: string;
};

export async function scrapeGoogleReviews(
  keyword: string
): Promise<ScrapedSignal[]> {
  try {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      console.error("[scrapeGoogleReviews] GOOGLE_PLACES_API_KEY not set in .env.local");
      return [];
    }

    console.log(`[scrapeGoogleReviews] Searching for: "${keyword}"`);
    console.log(`[scrapeGoogleReviews] API key present: ${apiKey.slice(0, 8)}...${apiKey.slice(-4)}`);

    const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(keyword)}&key=${apiKey}`;
    const searchRes = await fetch(searchUrl);
    const searchData: TextSearchResponse = await searchRes.json();

    console.log(`[scrapeGoogleReviews] Search API status: ${searchData.status}`);
    if (searchData.error_message) {
      console.error(`[scrapeGoogleReviews] Search API error: ${searchData.error_message}`);
      return [];
    }
    console.log(`[scrapeGoogleReviews] Found ${searchData.results?.length ?? 0} places`);

    const places = (searchData.results ?? []).slice(0, 3);

    if (places.length === 0) {
      console.log("[scrapeGoogleReviews] No places found, returning []");
      return [];
    }

    for (const p of places) {
      console.log(`[scrapeGoogleReviews]   - ${p.name} (place_id: ${p.place_id})`);
    }

    const signals: ScrapedSignal[] = [];

    for (const place of places) {
      try {
        console.log(`[scrapeGoogleReviews] Fetching reviews for: ${place.name}`);
        const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=name,reviews&key=${apiKey}`;
        const detailsRes = await fetch(detailsUrl);
        const detailsData: DetailsResponse = await detailsRes.json();

        console.log(`[scrapeGoogleReviews]   Details API status: ${detailsData.status}`);
        if (detailsData.error_message) {
          console.error(`[scrapeGoogleReviews]   Details API error: ${detailsData.error_message}`);
          continue;
        }

        const reviews = detailsData.result?.reviews ?? [];
        console.log(`[scrapeGoogleReviews]   Total reviews returned: ${reviews.length}`);

        const lowRated = reviews.filter((r) => r.rating <= 2);
        console.log(`[scrapeGoogleReviews]   Reviews with rating <= 2: ${lowRated.length}`);

        if (reviews.length > 0 && lowRated.length === 0) {
          console.log(`[scrapeGoogleReviews]   Ratings found: [${reviews.map((r) => r.rating).join(", ")}]`);
        }

        for (const review of lowRated) {
          signals.push({
            company_name: detailsData.result.name || place.name,
            platform: "google_reviews",
            raw_text: review.text,
            source_url: `https://maps.google.com/?cid=${place.place_id}`,
            author: review.author_name,
            star_rating: review.rating,
          });
        }
      } catch (err) {
        console.error(
          `[scrapeGoogleReviews] Failed to fetch details for ${place.name}:`,
          err
        );
      }
    }

    console.log(`[scrapeGoogleReviews] Total low-rated reviews collected: ${signals.length}`);
    const result = signals.slice(0, 10);
    console.log(`[scrapeGoogleReviews] Returning ${result.length} results`);
    return result;
  } catch (error) {
    console.error("[scrapeGoogleReviews] Error:", error);
    return [];
  }
}
