import React from "react";
import { Box } from "@chakra-ui/react";
import { useTabwire } from "@tabwire/page/react";
import { tabwire } from "./tabwire";

// The AI connection's state in the top bar of every screen, once this browser is connected to a relay.
// Before that (no relay, a setup left halfway, or the browser disconnected) the top bar shows nothing of
// the AI: the roster footer's link is the way in. Opens the connect dialog.
const LOOK: Record<string, { dot: string; ring?: boolean; label: string; title: string }> = {
  connected: { dot: "good", label: "AI", title: "AI-asszisztens: csatlakozva. Az AI ezen a lapon dolgozik." },
  "in-use-elsewhere": { dot: "fgFaint", ring: true, label: "AI máshol", title: "AI máshol: az AI-asszisztens egy másik lapon, böngészőben vagy eszközön dolgozik." },
  connecting: { dot: "warn", label: "AI…", title: "AI-asszisztens: kapcsolódás…" },
  unreachable: { dot: "warn", label: "AI…", title: "AI-asszisztens: a közvetítőszerver most nem érhető el." },
  "relay-outdated": { dot: "warn", label: "AI", title: "AI-asszisztens: a közvetítőszervert frissíteni kell." },
};
const IDLE = { dot: "fgFaint", ring: true, label: "AI", title: "AI-asszisztens: nincs csatlakoztatva." };

export const AiStatusChip: React.FC = () => {
  const { status } = useTabwire(tabwire);
  if (status === "needs-relay" || status === "needs-enrollment") return null;
  const look = LOOK[status] ?? IDLE;
  return (
    <Box as="button" type="button" onClick={() => tabwire.openConnectDialog()} title={look.title} aria-label={look.title} display="inline-flex" alignItems="center"
      gap="6px" h="30px" px="10px" flexShrink={0} borderRadius="999px" border="1px solid" borderColor="hair" bg="fieldBg" color="muted" fontFamily="system-ui"
      fontSize="12px" fontWeight={600} whiteSpace="nowrap" _hover={{ borderColor: "accent", color: "fg" }}>
      <Box as="span" w="8px" h="8px" borderRadius="50%" bg={look.ring ? "transparent" : look.dot} border={look.ring ? "1.5px solid" : "none"} borderColor={look.dot} />
      {look.label}
    </Box>
  );
};
