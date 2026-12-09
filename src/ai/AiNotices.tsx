import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { AiNotice, aiNotice, dismissAiNotice, subscribeAiNotice } from "./aiActivity";
import { tabwire } from "./tabwire";
import { findCharacter } from "./characters";

// What the AI just did, in a small card at the bottom (like the Drive sync notice): a change with a
// link to the character, a deletion with an undo, a change held back by the open editor, or the AI
// moving to another browser or device.
// - The live region is always there (role="status", it doesn't take the focus): screen readers announce
//   what appears in it.
// - A notice stays while the pointer or the focus is on it, or the tab is hidden (the AI often works while
//   the user is in another window: the undo must still be there when they look), and closing it gives
//   the focus back.
// - It's above the app's other notices at the bottom (an update, a Drive account change): it's brief.

const rise = keyframes`from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; }`;
const calm = { "@media (prefers-reduced-motion: reduce)": { animation: "none !important" } };

// how long each kind stays (ms); the takeover notice stays until it's answered
const STAY: Record<AiNotice["kind"], number | null> = { saved: 7000, deleted: 15000, blocked: 10000, elsewhere: null };

const Spark = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9z" />
    <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
  </svg>
);

const hidden = () => document.hidden;
const subscribeVisibility = (l: () => void) => {
  document.addEventListener("visibilitychange", l);
  return () => document.removeEventListener("visibilitychange", l);
};

const quoted = (names: string[]) => names.map((n) => `„${n}”`).join(", ");

const text = (n: AiNotice): { title: string; body?: string; warn?: boolean } => {
  switch (n.kind) {
    case "saved":
      if (n.conflict) return { title: `${n.client} módosította: „${n.name}”`, body: "Közben itt is változott, ezért mindkét változat megmaradt. Válaszd ki, melyik maradjon.", warn: true };
      return { title: `${n.client} ${n.created ? "létrehozta" : "módosította"}: „${n.name}”` };
    case "deleted":
      return { title: `${n.client} törölte: ${quoted(n.names)}` };
    case "blocked":
      return { title: `${n.client} módosítana egy karaktert`, body: "Amíg a szerkesztő nyitva van, nem teheti. Ments vagy lépj ki, aztán kérd újra.", warn: true };
    case "elsewhere":
      return { title: "Az AI-asszisztens máshol dolgozik", body: "Egy másik böngészőben vagy eszközön használja az alkalmazást, ott látod a módosításait." };
  }
};

export const AiNotices: React.FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
  const n = useSyncExternalStore(subscribeAiNotice, aiNotice);
  const hovered = useRef(false);
  const focused = useRef(false);
  const focusBack = useRef<HTMLElement | null>(null); // where the focus was before it came to the notice
  const [heldKey, setHeldKey] = useState<number | null>(null); // the notice the pointer or focus is on
  const tabHidden = useSyncExternalStore(subscribeVisibility, hidden);
  const held = n !== null && heldKey === n.key;
  const hold = (on: boolean) => setHeldKey(on && n ? n.key : null);

  useEffect(() => {
    const stay = n && STAY[n.kind];
    if (!n || !stay || held || tabHidden) return;
    const t = window.setTimeout(() => dismissAiNotice(n.key), stay);
    return () => window.clearTimeout(t);
  }, [n, held, tabHidden]);
  // closing it from its buttons: the pointer and the focus leave with it (no events say so)
  const close = (key: number) => {
    const back = focusBack.current;
    focusBack.current = null;
    hovered.current = focused.current = false;
    hold(false);
    dismissAiNotice(key);
    if (back?.isConnected) back.focus();
  };

  const content = n && text(n);
  const action = !n
    ? null
    : n.kind === "saved" && n.name
      ? { label: "Megnyitás", run: () => void (findCharacter(n.id) && onOpen(n.id)) } // unless deleted since
      : n.kind === "deleted"
        ? { label: "Visszaállítás", run: n.restore }
        : n.kind === "elsewhere"
          ? { label: "Használat itt", run: () => tabwire.takeOver() }
          : null;
  return (
    <Box
      role="status"
      aria-live="polite"
      position="fixed"
      left="50%"
      bottom="max(18px, calc(env(safe-area-inset-bottom) + 8px))"
      zIndex={62}
      transform="translateX(-50%)"
      w="min(420px, calc(100% - 32px))"
      fontFamily="system-ui"
      pointerEvents={n ? "auto" : "none"}
      onMouseEnter={() => ((hovered.current = true), hold(true))}
      onMouseLeave={() => ((hovered.current = false), hold(focused.current))}
      onFocus={(e: React.FocusEvent) => {
        if (!focused.current) focusBack.current = e.relatedTarget as HTMLElement | null;
        focused.current = true;
        hold(true);
      }}
      onBlur={(e: React.FocusEvent) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        focused.current = false;
        hold(hovered.current);
      }}
    >
      {n && content && (
        <Flex key={n.key} align="center" gap="12px" pl="12px" pr="8px" py="11px" borderRadius="16px" bg="sheet" border="1px solid" borderColor={content.warn ? "warn" : "accentBd"}
          boxShadow="0 18px 44px -12px rgba(20,30,50,.32), 0 2px 6px rgba(20,30,50,.08)" sx={{ animation: `${rise} 320ms cubic-bezier(.2,.8,.25,1) both`, ...calm }}>
          <Flex flexShrink={0} w="38px" h="38px" borderRadius="full" align="center" justify="center" bg={content.warn ? "warnSoft" : "accentSoft"} color={content.warn ? "warn" : "accentTx"}>
            {Spark}
          </Flex>
          <Box flex="1 1 auto" minW={0}>
            <Text fontSize="13.5px" fontWeight={700} color="fg" lineHeight="1.3" noOfLines={2}>{content.title}</Text>
            {content.body && <Text fontSize="12.5px" color="muted" lineHeight="1.4" mt="2px">{content.body}</Text>}
          </Box>
          {action && (
            <Box as="button" type="button" onClick={() => { action.run(); close(n.key); }} flexShrink={0} fontSize="13px" fontWeight={700} color="accentTx"
              bg="accentSoft" border="1px solid" borderColor="accentBd" borderRadius="9px" px="11px" py="6px" whiteSpace="nowrap">
              {action.label}
            </Box>
          )}
          <Box as="button" type="button" aria-label="Bezárás" onClick={() => close(n.key)} flexShrink={0} w="28px" h="28px" display="flex" alignItems="center"
            justifyContent="center" color="fgFaint" borderRadius="8px" _hover={{ color: "fg" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </Box>
        </Flex>
      )}
    </Box>
  );
};
