// Screen recordings of the live site, to use instead of the drawn cards. Put an .mp4 in
// public/clips/ and name it here, e.g. passkey: "clips/passkey.mp4". A scene shows its clip,
// muted, inside the browser card, from the clip's first frame.
export type ClipId = "passkey" | "faucet" | "credited" | "flips" | "withdraw" | "paid" | "explorer" | "auction";
export const CLIPS: Partial<Record<ClipId, string>> = {};
