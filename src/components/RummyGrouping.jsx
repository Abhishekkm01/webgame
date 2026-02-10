import React, { useState, useMemo } from "react";
import { Box, Typography } from "@mui/material";

/* ---------- CARD UTILS ---------- */
const suitOrder = { 0: 1, 1: 2, 2: 3, 3: 4, 5: 5 }; // Joker last

const sortCards = (cards) =>
  [...cards].sort((a, b) => {
    if (a.cardTypeValue !== b.cardTypeValue) {
      return suitOrder[a.cardTypeValue] - suitOrder[b.cardTypeValue];
    }
    return (a.cardNumber || 0) - (b.cardNumber || 0);
  });


/* ---------- CARD UI ---------- */
const Card = ({ card, active, onClick }) => (
  <Box
    onClick={onClick}
    sx={{
      width: 58,
      height: 86,
      borderRadius: 1,
      border: active ? "2px solid #1976d2" : "1px solid #333",
      background: "#fff",
      textAlign: "center",
      lineHeight: "86px",
      cursor: "pointer",
      mr: 0.5,
      userSelect: "none"
    }}
  >
    {card.label}
  </Box>
);

/* ---------- MAIN COMPONENT ---------- */
export default function RummyGrouping({ cards }) {
  const [groups, setGroups] = useState([[], [], [], []]);
  const [activeCard, setActiveCard] = useState(null);

  /* ---------- Remove card from all groups ---------- */
  const removeCard = (card, prev) =>
    prev.map(g => g.filter(c => c.cardIndex !== card.cardIndex));

  /* ---------- Move card to target group ---------- */
  const moveToGroup = (groupIndex) => {
    if (!activeCard) return;

    setGroups(prev => {
      let updated = removeCard(activeCard, prev);
      updated[groupIndex] = sortCards([
        ...updated[groupIndex],
        activeCard
      ]);
      return [...updated];
    });

    setActiveCard(null);
  };

  /* ---------- Move card back to ungrouped ---------- */
  const moveToUngrouped = () => {
    if (!activeCard) return;
    setGroups(prev => removeCard(activeCard, prev));
    setActiveCard(null);
  };

  /* ---------- Ungrouped Cards ---------- */
  const ungroupedCards = useMemo(() => {
    const used = groups.flat().map(c => c.cardIndex);
    return sortCards(cards.filter(c => !used.includes(c.cardIndex)));
  }, [cards, groups]);

  /* ---------- UI ---------- */
  return (
    <Box>
      {/* UNGROUPED */}
      <Typography variant="h6">Your Cards</Typography>
      <Box
        sx={{ display: "flex", mb: 2 }}
        onClick={moveToUngrouped}
      >
        {ungroupedCards.map(card => (
          <Card
            key={card.cardIndex}
            card={card}
            active={activeCard?.cardIndex === card.cardIndex}
            onClick={(e) => {
              e.stopPropagation();
              setActiveCard(card);
            }}
          />
        ))}
      </Box>

      {/* GROUPS */}
      {groups.map((group, i) => (
        <Box key={i} sx={{ mb: 2 }}>
          <Typography variant="subtitle2">
            Group {i + 1}
          </Typography>

          <Box
            sx={{
              display: "flex",
              minHeight: 96,
              p: 1,
              border: "1px dashed #aaa",
              borderRadius: 1,
              background: activeCard ? "#f5faff" : "transparent"
            }}
            onClick={() => moveToGroup(i)}
          >
            {group.map(card => (
              <Card
                key={card.cardIndex}
                card={card}
                active={activeCard?.cardIndex === card.cardIndex}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCard(card);
                }}
              />
            ))}

            {group.length === 0 && (
              <Typography
                variant="caption"
                sx={{ opacity: 0.5, ml: 1 }}
              >
                Tap card → tap here
              </Typography>
            )}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
