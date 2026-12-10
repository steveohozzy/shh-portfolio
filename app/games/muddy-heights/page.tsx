import type { Metadata } from "next";
import MuddyHeightsClient from "./MuddyHeightsClient";
import "./muddy-heights.css";

export const metadata: Metadata = {
  title: "Muddy Heights — Free Online 3D Game | SHH Design",
  description: "Play Muddy Heights free in your browser. Launch, bounce and cause chaos in this 3D arcade game, dodge obstacles, hit targets and unlock messy surprises.",
  keywords: ["Muddy Heights", "Muddy Heights game", "free online games", "3D arcade game", "browser games"],
  alternates: { canonical: "/games/muddy-heights" },
  openGraph: {
    title: "Play Muddy Heights Free Online | SHH Design",
    description: "Play the chaotic 3D Muddy Heights arcade game free in your browser. Launch, bounce, hit targets and cause mayhem.",
    url: "/games/muddy-heights",
    siteName: "SHH Design",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Play Muddy Heights Free Online | SHH Design",
    description: "A chaotic 3D arcade game. Play Muddy Heights free in your browser.",
  },
  robots: { index: true, follow: true },
};

export default function MuddyHeightsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: "Muddy Heights",
    description: "A free, chaotic 3D arcade game played in the browser. Launch, bounce, hit targets and cause mayhem.",
    url: "https://www.shhdesign.co.uk/games/muddy-heights",
    genre: ["Arcade", "Casual"],
    gamePlatform: "Web browser",
    applicationCategory: "Game",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    inLanguage: "en-GB",
    author: {
      "@type": "Organization",
      name: "SHH Design",
      url: "https://www.shhdesign.co.uk",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MuddyHeightsClient />
    </>
  );
}
