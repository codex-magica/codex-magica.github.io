import React from "react";
import { Box } from "@chakra-ui/react";
import { useTabwire } from "@tabwire/page/react";
import { tabwire } from "./tabwire";

// The roster footer's "AI-asszisztens" link: opens Tabwire's connect dialog; a dot while an AI app can use
// the characters through this tab.
export const AiConnectLink: React.FC = () => {
  const { status } = useTabwire(tabwire);
  const connected = status === "connected";
  return (
    <Box as="button" type="button" onClick={() => tabwire.openConnectDialog()} display="inline-flex" alignItems="center" gap="6px" color="muted" fontSize="12px"
      title={connected ? "Az AI-asszisztensed hozzáfér a karaktereidhez" : "Csatlakoztass egy AI-asszisztenst (Claude, ChatGPT…), hogy kezelhesse a karaktereidet"}>
      AI-asszisztens
      {connected && <Box as="span" role="img" aria-label="csatlakozva" w="7px" h="7px" borderRadius="50%" bg="good" />}
    </Box>
  );
};
