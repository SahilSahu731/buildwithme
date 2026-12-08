import { Home } from "@/components/features/home";
import { LegacyPostLink } from "@/components/feed/legacy-post-link";
export default function HomePage() {
  return (
    <>
      <LegacyPostLink />
      <Home />
    </>
  );
}
