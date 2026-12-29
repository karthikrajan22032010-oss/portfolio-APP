import { PublicPortfolio } from "@/components/PublicPortfolio";
import { fetchGitHubActivity, fetchLinkedInStatus } from "@/lib/integrations";
import { getPublishedPortfolio } from "@/lib/portfolio";
import { DEFAULT_PUBLISHED_SETTINGS } from "@/lib/themes";
import type { PublicPortfolioPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

const EMPTY_PORTFOLIO: PublicPortfolioPayload = {
  profile: null,
  settings: DEFAULT_PUBLISHED_SETTINGS,
  certificates: [],
  markSheets: [],
  placements: [],
  resumes: [],
};

export default async function HomePage() {
  let portfolio: PublicPortfolioPayload = EMPTY_PORTFOLIO;
  let databaseOffline = false;

  try {
    portfolio = await getPublishedPortfolio();
  } catch {
    databaseOffline = true;
  }

  const [github, linkedin] = await Promise.all([
    fetchGitHubActivity(),
    fetchLinkedInStatus(),
  ]);

  return (
    <PublicPortfolio
      portfolio={portfolio}
      github={github}
      linkedin={linkedin}
      databaseOffline={databaseOffline}
    />
  );
}
