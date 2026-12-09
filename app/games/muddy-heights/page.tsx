import type { Metadata } from "next";
import MuddyHeightsClient from "./MuddyHeightsClient";
import "./muddy-heights.css";

export const metadata: Metadata = {
  title: "Muddy Heights — Free Online 3D Game | SHH Design",
  description: "Play Muddy Heights, a chaotic 3D arcade game. Launch, bounce and cause mayhem in this free browser game from SHH Design.",
  alternates: { canonical: "/games/muddy-heights" },
  openGraph: {
    title: "Muddy Heights — SHH Design",
    description: "A very messy 3D arcade game. Launch, bounce and cause chaos.",
    url: "/games/muddy-heights",
    siteName: "SHH Design",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function MuddyHeightsPage() {
  return <MuddyHeightsClient />;
}
