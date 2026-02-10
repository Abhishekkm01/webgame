
import { useState, useEffect, useCallback, useRef,useMemo } from "react";
import { useParams } from "react-router-dom";
import { Box, Button, Typography, Paper, Grid, CircularProgress } from "@mui/material";
import { getSocket } from "./socket";

const Card = ({ card, onClick,active }) => {
  const getCardDisplay = (card) => {
    const suits = { 0: "♣", 1: "♦", 2: "♥", 3: "♠", 5: "🃏" };
    const values = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

    if (!card) return { symbol: "", value: "" };
    if (card.cardTypeValue === 5) return { symbol: "🃏", value: "Joker" };

    return {
      symbol: suits[card.cardTypeValue] || "",
      value: values[(card.cardNumber || 1) - 1] || String(card.cardNumber || "")
    };
  };

  const { symbol, value } = getCardDisplay(card);

  return (
    <Paper
      elevation={3}
      onClick={onClick}
      sx={{
        width: 80,
        height: 120,
        m: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        p: 1,
        userSelect: "none",
        backgroundColor: "white",
        borderRadius: 2,
        border: active ? "2px solid #1976d2" : "1px solid #333",
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.2s",
        "&:hover": {
          transform: onClick ? "translateY(-2px)" : "none",
          boxShadow: onClick ? 6 : 3
        }
      }}
    >
      <Typography variant="h6" align="left">
        {symbol}
      </Typography>
      <Typography variant="h5" align="center">
        {value}
      </Typography>
      <Typography variant="h6" align="right" sx={{ transform: "rotate(180deg)" }}>
        {symbol}
      </Typography>
    </Paper>
  );
};


const GameRoom = ({ cardss, joinRoomCode }) => {
  const { roomId } = useParams();
  const socketRef = useRef(null);
  const myPlayerId = typeof window !== "undefined" ? localStorage.getItem("playerId") : null;

  // Game state
  const [timeLeft, setTimeLeft] = useState(30);
  const [cards, setCards] = useState(cardss || []);
  const [gameState, setGameState] = useState("waiting");
  const [players, setPlayers] = useState([]);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [waitingTime, setWaitingTime] = useState(40);
  const [showCardMsg, setShowCardMsg] = useState(null);
  const [winnerMsg, setWinnerMsg] = useState(null);
  const [showCard, setShowCard] = useState([]);
  const [showDisplay, setShowDisplay] = useState(false);
  const [cardDropTimeCount, setCardDropTimeCount] = useState(60);
  // Replace the existing groups state with a single group
const [group, setGroup] = useState([cardss]);

  // Group and selection state

   const [groups, setGroups] = useState([[], [], [], []]);
    const [activeCard, setActiveCard] = useState(null);
  
    /* ---------- Remove card from all groups ---------- */
    const removeCard = (card, prev) =>
      prev.map(g => g.filter(c => c.cardIndex !== card.cardIndex));
  
    /* ---------- Move card to target group ---------- */
  const moveToGroup = (groupIndex, targetCard = null) => {
  if (!activeCard) return;

  setGroups(prev => {
    let updated = [...prev];

    // Find source group + index
    let sourceGroupIndex = -1;
    let sourceCardIndex = -1;

    updated.forEach((g, gi) => {
      const ci = g.findIndex(c => c.cardIndex === activeCard.cardIndex);
      if (ci !== -1) {
        sourceGroupIndex = gi;
        sourceCardIndex = ci;
      }
    });

    // 👉 CASE 1 — swap inside same group
    if (
      targetCard &&
      sourceGroupIndex === groupIndex
    ) {
      const targetIndex = updated[groupIndex]
        .findIndex(c => c.cardIndex === targetCard.cardIndex);

      // swap
      [
        updated[groupIndex][sourceCardIndex],
        updated[groupIndex][targetIndex]
      ] = [
        updated[groupIndex][targetIndex],
        updated[groupIndex][sourceCardIndex]
      ];

      return updated;
    }

    // Remove from source
    if (sourceGroupIndex !== -1) {
      updated[sourceGroupIndex].splice(sourceCardIndex, 1);
    }

    // Add to target group
    updated[groupIndex].push(activeCard);

    return updated;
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
        return cards.filter(c => !used.includes(c.cardIndex));
      }, [cards, groups]);

  const [selectedCards, setSelectedCards] = useState([]);
  const [swapMode, setSwapMode] = useState({
    isActive: false,
    sourceGroupIndex: null,
    sourceCardIndex: null
  });

  const [turnAndCard, setTurnAndCard] = useState({
    openCard: null,
    nextCard: null
  });

  // Helper functions
  const isMyTurn = currentPlayer != null && myPlayerId != null && String(currentPlayer) === String(myPlayerId);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };  // Card grouping and selection
  
  const toggleCardSelection = (card) => {
  setSelectedCards(prev => 
    prev.some(c => c.cardNumber === card.cardNumber && c.cardTypeValue === card.cardTypeValue)
      ? prev.filter(c => !(c.cardNumber === card.cardNumber && c.cardTypeValue === card.cardTypeValue))
      : [...prev, card]
  );
};


  const handleCardClick = (groupIndex, cardIndex, card) => {
    if (!swapMode.isActive) {
      toggleCardSelection(card);
      return;
    }

    // If in swap mode and clicking on a different group
    if (groupIndex !== swapMode.sourceGroupIndex) {
      const newGroups = [...groups];
      const sourceCard = newGroups[swapMode.sourceGroupIndex][swapMode.sourceCardIndex];
      
      // Remove card from source group
      newGroups[swapMode.sourceGroupIndex].splice(swapMode.sourceCardIndex, 1);
      
      // Add card to target group
      newGroups[groupIndex].push(sourceCard);
      
      setGroups(newGroups);
    }
    
    // Reset swap mode
    setSwapMode({
      isActive: false,
      sourceGroupIndex: null,
      sourceCardIndex: null
    });
  };

  const cancelSwap = () => {
    setSwapMode({
      isActive: false,
      sourceGroupIndex: null,
      sourceCardIndex: null
    });
  };

    // Socket event handlers
  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    const onPlayerObject = (match) => {
      if (!match) return;
      console.log("playerObject", match);

      setPlayers(match.players || []);
      setGameState(match.state || match.gameState || "waiting");

      if (match.turnAndCard && match.turnAndCard.userId != null) {
        setCurrentPlayer(String(match.turnAndCard.userId));
      } else if (match.currentPlayerId != null) {
        setCurrentPlayer(String(match.currentPlayerId));
      }

      if (match.turnAndCard) {
        setTurnAndCard({
          openCard: match.turnAndCard.openCard || null,
          nextCard: match.turnAndCard.nextCard || match.turnAndCard.nextcard || null
        });
      }

      if (myPlayerId && Array.isArray(match.players)) {
        const me = match.players.find((p) => String(p.userId ?? p.id) === String(myPlayerId));
        if (me && me.cards) setCards(me.cards);
      }
    };

    const onRemainingCardsAndTurn = (data) => {
      if (!data) return;
      
      if (data.turnAndCard) {
        setTurnAndCard({
          openCard: data.turnAndCard.openCard || null,
          nextCard: data.turnAndCard.nextCard || data.turnAndCard.nextcard || null
        });

        if (data.turnAndCard.userId != null) {
          setCurrentPlayer(String(data.turnAndCard.userId));
        }
      }

      if (data.players) {
        setPlayers(data.players);
        if (myPlayerId) {
          const me = data.players.find((p) => String(p.userId ?? p.id) === String(myPlayerId));
          if (me && me.cards) setCards(me.cards);
        }
      }

      if (data.match) onPlayerObject(data.match);
    };

    const onUpdateCards = (payload) => {
      if (!payload) return;
      if (payload.userId && String(payload.userId) === String(myPlayerId)) {
        setCards(payload.cards || []);
      } else if (!payload.userId && payload.cards) {
        setCards(payload.cards);
      }
    };

    const onGameStateUpdate = (payload) => {
      if (!payload) return;
      setGameState(payload.state || "waiting");
      setPlayers(payload.players || []);
      if (payload.currentPlayerId != null) setCurrentPlayer(String(payload.currentPlayerId));
      if (payload.turnAndCard) {
        setTurnAndCard({
          openCard: payload.turnAndCard.openCard || null,
          nextCard: payload.turnAndCard.nextCard || payload.turnAndCard.nextcard || null
        });
      }
      if (myPlayerId && Array.isArray(payload.players)) {
        const me = payload.players.find((p) => String(p.userId ?? p.id) === String(myPlayerId));
        if (me && me.cards) setCards(me.cards);
      }
    };

    const onError = (err) => {
      console.error("Socket error", err);
      setError(err?.message || "Socket error");
      setIsLoading(false);
    };

    // Register event listeners
    socket.on("playerObject", onPlayerObject);
    socket.on("remainingCardsAndTurn", onRemainingCardsAndTurn);
    socket.on("updateCards", onUpdateCards);
    socket.on("gameStateUpdate", onGameStateUpdate);
    socket.on("error", onError);
    socket.on("waitingCountdown", setWaitingTime);
    socket.on("sendShowCardMsg", setShowCardMsg);
    socket.on("winnerMsg", setWinnerMsg);

    socket.on("cardDropTimeCount", (data)=>{
      console.log("cardDropTimeCount", data);
      // // setCardDropTimeCount(data[0])
      // setCardDropTimeCount(Number(data));

      const time = Number(String(data).split(",")[0]);
setCardDropTimeCount(time);

    });


    // Join room if needed
    const joinId = joinRoomCode || roomId;
    if (joinId) {
      socket.emit("joinRoom", { roomId: joinId });
    }

    // Cleanup
    return () => {
      socket.off("playerObject", onPlayerObject);
      socket.off("remainingCardsAndTurn", onRemainingCardsAndTurn);
      socket.off("updateCards", onUpdateCards);
      socket.off("gameStateUpdate", onGameStateUpdate);
      socket.off("error", onError);
      socket.off("waitingCountdown");
      socket.off("sendShowCardMsg");
      socket.off("winnerMsg");
    };
  }, [joinRoomCode, roomId, myPlayerId]);
    // Game actions
  const handleGetCard = useCallback((card, cardName) => {
    const socket = socketRef.current;
    if (!socket || !isMyTurn) return;

    const payload = {
      cardThrow: cardName,
      getcard: card,
      userId: Number(myPlayerId),
      tableId: String(joinRoomCode || roomId),
      roomId: roomId || 0,
      point: 80,
      cards,
      cardGroup: { groups: [], result: "" },
      isCard: false
    };

    socket.emit("getCard", payload, (response) => {
      if (!response) return;
      if (response.cards) setCards(response.cards);
    });
  }, [cards, gameState, isMyTurn, joinRoomCode, roomId, myPlayerId]);


    // Click on openCard / nextCard to pick it
  const handleGetCard1 = useCallback(
    (card,cardName) => {
      const socket = socketRef.current;
      if (!socket) {
        console.warn("Socket not ready");
        return;
      }

      const payload = {
        cardThrow:cardName ,
        getcard: card,
         userId: Number(myPlayerId),
        tableId: String(joinRoomCode) || String(roomId),
        roomId: roomId || 96,
        point: 80,
        cards,
        cardGroup: { groups: [13], result: "" },
        isCard: false
      };

      console.log("emit getCard (specific)", payload);
      try {
        socket.emit("getCard", payload, (response) => {
          if (!response) {
            console.warn("no response from server (getCard specific)");
            return;
          }

          console.log("response from getCard event"+response)
          if (response.cards) setCards(response.cards);
          if (response.match) {
            // If server returned match, update relevant states quickly
            if (response.match.players) setPlayers(response.match.players);
            if (response.match.turnAndCard) {
              setTurnAndCard({
                openCard: response.match.turnAndCard.openCard || null,
                nextCard: response.match.turnAndCard.nextCard || response.match.turnAndCard.nextcard || null
              });
            }
            if (myPlayerId && Array.isArray(response.match.players)) {
              const me = response.match.players.find((p) => String(p.userId ?? p.id) === String(myPlayerId));
              if (me && me.cards) setCards(me.cards);
            }
          }
        });
      } catch (err) {
        console.error("emit getCard error", err);
      }
    },
    [cards, gameState, isMyTurn, joinRoomCode, roomId, myPlayerId]
  );

// const handleDropCard = useCallback(() => {
//   const socket = socketRef.current;
//   if (!socket || !isMyTurn || !activeCard) return;

  // // Remove card from its group
  // setGroups(prevGroups => {
  //   return prevGroups.map(group => 
  //     group.filter(card => 
  //       !(card.cardNumber === activeCard.cardNumber && 
  //         card.cardTypeValue === activeCard.cardTypeValue)
  //     )
  //   );
  // });

//   const payload = {
//     userId: Number(myPlayerId),
//     tableId: String(joinRoomCode || roomId),
//     card: activeCard,
//     point: 80,
//     userCards: cards.filter(c => 
//       !(c.cardNumber === activeCard.cardNumber && 
//         c.cardTypeValue === activeCard.cardTypeValue)
//     ),
//     cardGroup: { groups: groups.map(g => g.length), result: "" },
//     isCard: false
//   };

//   socket.emit("dropCard", payload, (response) => {
//     if (response?.playerCards) {
//       setCards(response.playerCards);
//       setActiveCard(null); // Clear the active card after successful drop
//     }
//   });
// }, [activeCard, cards, groups, isMyTurn, joinRoomCode, roomId, myPlayerId]);



const handleDropCard = useCallback(() => {
  const socket = socketRef.current;
  if (!socket || !isMyTurn || !activeCard) return;

  // Create a copy of the active card before clearing it
  const cardToDrop = { ...activeCard };
    // Remove card from its group
  setGroups(prevGroups => {
    return prevGroups.map(group => 
      group.filter(card => 
        !(card.cardNumber === activeCard.cardNumber && 
          card.cardTypeValue === activeCard.cardTypeValue)
      )
    );
  });
  
  // Clear the active card immediately
  setActiveCard(null);

  const payload = {
    userId: Number(myPlayerId),
    tableId: String(joinRoomCode || roomId),
    card: cardToDrop,  // Use the copied card
    point: 80,
    userCards: cards.filter(c => 
      !(c.cardNumber === cardToDrop.cardNumber && 
        c.cardTypeValue === cardToDrop.cardTypeValue)
    ),
    cardGroup: { groups: groups.map(g => g.length), result: "" },
    isCard: false
  };

  socket.emit("dropCard", payload, (response) => {
    if (response?.playerCards) {
      setCards(response.playerCards);
      // No need to clear activeCard here as we already did it above
    } else {
      // If there was an error, you might want to handle it here
      console.error("Failed to drop card:", response?.message);
    }
  });
}, [activeCard, cards, groups, isMyTurn, joinRoomCode, roomId, myPlayerId]);

  const handleShowCards=useCallback(()=>{
  console.log('handleShowCard is called');
  const socket=socketRef.current;
  if (!socket) return;

  const playerId = localStorage.getItem("playerId");
  const tableId = joinRoomCode || roomId;
  
  console.log(groups);
  const payload = {
  userId: String(playerId),
  tableId: String(tableId),
  socketId: socket.id,

  cardGroup: {
    groups: groups.map(g => g.length),
    result: ""
  },
  cards: groups.flat(),
  showCard: activeCard, // one card object

  isCard: false,
  point: 0
};

console.log("ShowCards",payload);

  socket.emit('showCards',payload,(response)=>{
    console.log("showCard response"+response);

  })

},[activeCard, cards, groups, isMyTurn, joinRoomCode, roomId, myPlayerId])


    // Render the game UI
  return (
    <Box sx={{ p: 3, maxWidth: 1200, margin: "0 auto" }}>
      {/* Game Header */}
      <Box sx={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        mb: 3, 
        p: 2, 
        bgcolor: "primary.main", 
        color: "white", 
        borderRadius: 1 
      }}>
        <Typography variant="h5">Room: {joinRoomCode || roomId}</Typography>
        <Typography variant="h6">Time: {waitingTime}</Typography>
        <Typography variant="h6">Time: {cardDropTimeCount}</Typography>
        
        <Typography variant="subtitle1">
          {gameState.charAt(0).toUpperCase() + gameState.slice(1)}
          {isMyTurn && " (Your Turn)"}
        </Typography>
      </Box>   
<Box>

        {/* Open / Next Cards */}
      <Box>
        <Typography variant="h6" gutterBottom>Game Cards</Typography>
        <Box sx={{ display: "flex", gap: 4, minHeight: 200, alignItems: "center", justifyContent: "center", mb: 4 }}>
          <Box sx={{ textAlign: "center" }}>
            <Typography variant="subtitle1" gutterBottom>Open Card</Typography>
            {turnAndCard.openCard ? <Card card={turnAndCard.openCard} onClick={() => handleGetCard1(turnAndCard.openCard,"open")} /> : <Typography>No open card</Typography>}
          </Box>
          <Box sx={{ textAlign: "center" }}>
            <Typography variant="subtitle1" gutterBottom>Next Card</Typography>
            {turnAndCard.nextCard ? <Card card={turnAndCard.nextCard} onClick={() => handleGetCard1(turnAndCard.nextCard,"nextcard")} /> : <Typography>No next card</Typography>}
          </Box>
        </Box>
      </Box>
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
  setActiveCard(card); // just select it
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

  // If a card already selected → swap
  if (activeCard && activeCard.cardIndex !== card.cardIndex) {
    moveToGroup(i, card);
  } else {
    setActiveCard(card);
  }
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
     

     <Box>
<button  disabled={!activeCard || !isMyTurn} style={{backgroundColor:"green",marginRight:10,width:"150px",height:"45px"}} onClick={()=>handleShowCards()}>showCard</button>
{/* <button style={{backgroundColor:"green",marginRight:10,width:"150px",height:"45px"}} onClick={()=>handleDropCard()}>DropCard</button> */}
<button 
  onClick={handleDropCard}
  disabled={!activeCard || !isMyTurn}
  style={{backgroundColor: "green", marginRight: 10, width: "150px", height: "45px"}}
>
  Drop Card
</button>
     </Box>

      {/* Game Messages */}
      {showCardMsg && (
        <Box sx={{ 
          mt: 3, 
          p: 2, 
          bgcolor: "info.light", 
          color: "white", 
          borderRadius: 1,
          textAlign: "center"
        }}>
          <Typography variant="subtitle1">{showCardMsg}</Typography>
        </Box>
      )}

      {winnerMsg && (
        <Box sx={{ 
          mt: 3, 
          p: 3, 
          bgcolor: "success.main", 
          color: "white", 
          borderRadius: 1,
          textAlign: "center"
        }}>
          <Typography variant="h5">{winnerMsg}</Typography>
        </Box>
      )}
    </Box>
  );
};

export default GameRoom;

