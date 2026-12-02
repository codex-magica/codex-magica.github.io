import React, { useEffect, useLayoutEffect, useRef } from "react";
import { Box, BoxProps } from "@chakra-ui/react";
import { ParchPanel } from "./ParchPanel";
import { refreshStatusTint } from "./statusTint";

// Shared modal scaffolding. Every dialog in the app is a fixed dimmed overlay holding a centred
// ParchPanel; clicking the backdrop closes it, clicking the panel doesn't. Previously copy-pasted
// into DetailModal, WeaponModal, VitalModal and InventoryQtyModal.

// Escape closes the TOPMOST open layer only. Every dismissable layer (modal, popover, the creator
// screen) registers here on mount; the last one mounted is the one Esc acts on.
const escStack: React.MutableRefObject<() => void>[] = [];
export const useEscClose = (onClose: () => void) => {
  const ref = useRef(onClose);
  useLayoutEffect(() => {
    ref.current = onClose; // the latest handler, for the key listener below
  });
  useEffect(() => {
    escStack.push(ref);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && escStack[escStack.length - 1] === ref) {
        e.preventDefault();
        ref.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      const i = escStack.indexOf(ref);
      if (i >= 0) escStack.splice(i, 1);
      window.removeEventListener("keydown", onKey);
      refreshStatusTint(); // a layer closed: let iOS pick the status bar colour again
    };
  }, []);
};

export const ModalShell: React.FC<{
  onClose: () => void;
  width: string; // e.g. "min(360px, 100%)"
  maxH?: string; // screen-relative (vh) — divided by the desktop UI scale so it stays a true screen fraction
  zIndex?: number;
  overlayPad?: string;
  children: React.ReactNode;
}> = ({ onClose, width, maxH = "92vh", zIndex = 45, overlayPad = "20px", children }) => {
  useEscClose(onClose);
  return (
    <Box position="fixed" inset={0} zIndex={zIndex} bg="overlayBg" display="flex" alignItems="center" justifyContent="center" p={overlayPad} onClick={onClose}
      // The overlay + panel both carry onClick (backdrop closes, panel stops propagation), which makes
      // the whole modal a tap target — so mobile paints its default tap-highlight box on every touch,
      // read as a flicker. Kill it here; the property inherits down to the panel and all its controls.
      sx={{ WebkitTapHighlightColor: "transparent" }}>
      {/* vh resolves against the REAL viewport, but #root's desktop scaling (--app-zoom, index.css)
          multiplies rendered lengths — divide so "92vh" still means 92% of the screen when scaled. */}
      <ParchPanel role="dialog" aria-modal="true" onClick={(e: React.MouseEvent) => e.stopPropagation()} layerStyle="squircle12" p={0} w={width} maxH={`calc((${maxH}) / var(--app-zoom, 1))`} display="flex" flexDirection="column" overflow="hidden" boxShadow="modal">
        {children}
      </ParchPanel>
    </Box>
  );
};

const CLOSE = {
  sm: { box: "30px", top: "13px", right: "14px", fs: "14px" },
  md: { box: "32px", top: "14px", right: "16px", fs: "15px" },
};

// The absolute close "✕" in a modal header. `size` is the only thing that varied between dialogs.
// Drawn as an SVG cross (not the ✕ glyph, whose font metrics sit slightly above optical center) so it
// lands dead-centre in the button.
export const ModalCloseButton: React.FC<{ onClose: () => void; size?: "sm" | "md" }> = ({ onClose, size = "sm" }) => {
  const c = CLOSE[size];
  return (
    <Box as="button" type="button" onClick={onClose} aria-label="Bezárás" position="absolute" top={c.top} right={c.right} w={c.box} h={c.box} borderRadius="8px" border="1px solid" borderColor="hair" bg="fieldBg" color="muted" display="inline-flex" alignItems="center" justifyContent="center" lineHeight={0}>
      <svg width={c.fs} height={c.fs} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
      </svg>
    </Box>
  );
};

// The centred, bottom-ruled header block with the close button. `children` is the title/subtitle.
export const ModalHeader: React.FC<{
  onClose: () => void;
  closeSize?: "sm" | "md";
  px?: BoxProps["px"];
  pt?: BoxProps["pt"];
  pb?: BoxProps["pb"];
  children: React.ReactNode;
}> = ({ onClose, closeSize = "sm", px = "24px", pt = "18px", pb = "13px", children }) => (
  <Box position="relative" px={px} pt={pt} pb={pb} borderBottom="1px solid" borderColor="rule" textAlign="center">
    <ModalCloseButton onClose={onClose} size={closeSize} />
    {children}
  </Box>
);
