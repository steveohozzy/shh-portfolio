"use client";
import dynamic from "next/dynamic";

const MuddyHeightsGame = dynamic(() => import("./MuddyHeightsGame"), {
  ssr: false,
  loading: () => <div className="muddy-loading"><span>💩</span><strong>Loading Muddy Heights…</strong></div>,
});

export default function MuddyHeightsClient() {
  return <MuddyHeightsGame />;
}
