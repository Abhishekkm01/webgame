import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Typography,
  Slider,
  Grid,
  ToggleButtonGroup,
  ToggleButton,
  RadioGroup,
  FormControlLabel,
  Radio,
  TextField,
} from "@mui/material";

import { getSocket } from "./socket";
import GameRoom from "./GameRoom";
const PrivateGame = ({ onBack }) => {
  const [step, setStep] = useState(0); // 0: Game Type Selection, 1: Configuration
  const [selectedGameType, setSelectedGameType] = useState(null);
  const [rooms, setRooms] = useState([]); // Fetched room data
  const [players, setPlayers] = useState([]);
  const [selectedPlayers, setSelectedPlayers] = useState(null);
  const [pointRange, setPointRange] = useState({ min: 0, max: 0 });
  const [selectedPointValue, setSelectedPointValue] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [poolType, setPoolType] = useState(null); // For Pool
  const [dealType, setDealType] = useState(null); // For Deal
  const [availableDealTypes, setAvailableDealTypes] = useState([]); // Dynamic Deal Types
  const [availablePoolTypes, setAvailablePoolTypes] = useState([]); // Dynamic Pool Types
  const [amount, setAmount] = useState(0); // For Amount Selection
  const [joinRoomCode, setJoinRoomCode] = useState("");
  const [bestOfDealTypes,setbestOfDealTypes]=useState([]);
  const [roomID,setRoomID]=useState("");
  const [socket, setSocket] = useState(null);
  const [tableId,setTableId]=useState(null);
  let [cards,setCards]=useState([
        {
            "cardIndex": 2785396697402,
            "cardTypeValue": 5,
            "cardNumber": 0,
            "numberValue": 0
        },
        {
            "cardIndex": 84068793462,
            "cardTypeValue": 1,
            "cardNumber": 1,
            "numberValue": 10
        },
        {
            "cardIndex": 65260039353,
            "cardTypeValue": 1,
            "cardNumber": 1,
            "numberValue": 10
        },
        {
            "cardIndex": 63209616432,
            "cardTypeValue": 1,
            "cardNumber": 2,
            "numberValue": 2
        },
        {
            "cardIndex": 48012611579,
            "cardTypeValue": 2,
            "cardNumber": 2,
            "numberValue": 2
        },
        {
            "cardIndex": 57744728606,
            "cardTypeValue": 2,
            "cardNumber": 2,
            "numberValue": 2
        },
        {
            "cardIndex": 19433544111,
            "cardTypeValue": 3,
            "cardNumber": 3,
            "numberValue": 3
        },
        {
            "cardIndex": 34957158323,
            "cardTypeValue": 2,
            "cardNumber": 3,
            "numberValue": 3
        },
        {
            "cardIndex": 38894803963,
            "cardTypeValue": 0,
            "cardNumber": 5,
            "numberValue": 5
        },
        {
            "cardIndex": 76795637352,
            "cardTypeValue": 3,
            "cardNumber": 7,
            "numberValue": 7
        },
        {
            "cardIndex": 59133948750,
            "cardTypeValue": 1,
            "cardNumber": 7,
            "numberValue": 7
        },
        {
            "cardIndex": 20137282809,
            "cardTypeValue": 2,
            "cardNumber": 9,
            "numberValue": 9
        },
        {
            "cardIndex": 43492465495,
            "cardTypeValue": 3,
            "cardNumber": 12,
            "numberValue": 10
        }
    ]
);

let [gameRoute, setGameRoute] = useState(false);


  
  useEffect(() => {
    const token = localStorage.getItem("token");
    const playerId = localStorage.getItem("playerId");

    if (!token || !playerId) {
      console.error("❌ Missing token or playerId in localStorage");
      return;
    }

    // ✅ Establish socket connection
    const newSocket = getSocket();

    // ✅ Connection event listeners
    newSocket.on("connect", () => {
      console.log("✅ Socket connected successfully:", newSocket.id);
    });

    newSocket.on("connect_error", (error) => {
      console.error("❌ Socket connection error:", error.message);
    });

    newSocket.on("disconnect", (reason) => {
      console.warn("⚠️ Socket disconnected:", reason);
    });

    // Save socket instance
    setSocket(newSocket);

  }, []);

  const handleCreateGame = () => {
    if (!socket) {
      alert("Socket not connected yet. Please wait...");
      return;
    }

    if (!selectedRoomId) {
      alert("Please select a valid room first!");
      return;
    }

    const payload = {
      roomId: selectedRoomId,
      players: selectedPlayers,
      gameType: selectedGameType,
      pointValue: selectedPointValue,
      amount,
      poolType,
      dealType,
    };

    console.log("📤 Emitting createPrivateRoom with payload:", payload);
    // Step 1: Create room
socket.emit("createPrivateRoom", payload);

// Step 2: Server sends room details
socket.on("getPrivateRoomDetails", (data) => {
  console.log("📥 getPrivateRoomDetails:", data);
  setTableId(data.tableId);
  if (data) {
    setTableId(data.tableId);
    // Step 3: Now join the room
    socket.emit("joinPrivateRoom", {
      tableId: data.tableId,
      roomId: selectedRoomId
    });

  } else {
    alert(data.message || "Failed to create room");
  }
});


socket.on('playerObject',(data)=>{

  const defaultCards = [
  { cardIndex: 0, cardNumber: 0, cardTypeValue: 0, numberValue: 0 }
];
    console.log("📥 Received playerObject:", data)
    console.log(data[0].cards);
    setCards(data?.[0]?.cards?.length ? data[0].cards : defaultCards);
    setRoomID(selectedRoomId)
    setGameRoute(true)
  })


  };
  // Fetch room data from API
  useEffect(() => {
    const fetchRoomData = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          "http://65.2.184.124:3020/game/getRoomDetails",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setRooms(data.data || []);

          // Dynamically filter rooms based on gameOrPoint and gameVisible
          const poolRooms = data.data.filter(
            (room) =>
              room.gameType === "Pool" &&
              (room.gameVisible === "Both" || room.gameVisible === "Private")
          );

          // Extract unique pool types from gameOrPoint (e.g., 101, 201, etc.)
          const poolTypes = Array.from(
            new Set(poolRooms.map((room) => room.gameOrPoint))
          );
          setAvailablePoolTypes(poolTypes);

          // Similarly, filter rooms for Deal (gameOrPoint: 2, 3)
          const dealRooms = data.data.filter(
            (room) =>
              room.gameOrPoint === 2 || room.gameOrPoint === 3
          );

          const dealTypes = Array.from(
            new Set(dealRooms.map((room) => room.gameOrPoint))
          );
     // Separate filtering for Bestof game type
     const bestOfRooms = data.data.filter(
      (room) =>
        room.gameType === "Bestof" &&
        room.gameVisible === "Private"
    );
    const bestOfDealTypes = Array.from(
      new Set(bestOfRooms.map((room) => room.gameOrPoint))
    );
    setbestOfDealTypes(bestOfDealTypes)
          setAvailableDealTypes(dealTypes);
        } else {
          console.error("Failed to fetch room data:", response.status);
        }
      } catch (error) {
        console.error("Error fetching room data:", error);
      }
    };

    fetchRoomData();
  }, []);

  // Update players and point range when a game type is selected
  useEffect(() => {
    if (selectedGameType) {
      const filteredRooms = rooms.filter(
        (room) =>
          // room.gameType === selectedGameType && room.gameVisible === "Private"
         room.gameType === selectedGameType && room.gameVisible === "Private" || room.gameVisible==='Both'
        
      );

      console.log(filteredRooms)

      const uniquePlayers = [
        ...new Set(filteredRooms.map((room) => room.players)),
      ].sort((a, b) => a - b);

      const pointValues = filteredRooms.map((room) => room.gameOrPoint);
      const minPoint = Math.min(...pointValues);
      const maxPoint = Math.max(...pointValues);

      setPlayers(uniquePlayers);

      setSelectedPlayers(uniquePlayers.length ? uniquePlayers[0] : null);
      setPointRange({ min: minPoint || 0, max: maxPoint || 0 });
      setSelectedPointValue(minPoint || null);
    }
  }, [selectedGameType, rooms]);

  // Update selectedRoomId based on selected players and point value
  useEffect(() => {
    if (selectedPlayers !== null && selectedGameType) {
      const room = rooms.find(
        (room) =>
          room.gameType === selectedGameType &&
          room.players === selectedPlayers &&
          room.gameOrPoint === selectedPointValue
      );
      setSelectedRoomId(room ? room.roomId : null);
    }
  }, [selectedPlayers, selectedPointValue, selectedGameType, rooms]);

 const handleBack = () => {
  if (step === 3) {
    // Back from Join Table → Go to Select Mode
    setStep(0);
  } else if (step === 2) {
    // Back from Configure → Go to Select Game Type
    setStep(1);
    setSelectedGameType(null);
  } else if (step === 1) {
    // Back from Select Game Type → Go to Select Mode
    setStep(0);
  } else {
    // If already at the first screen
    onBack && onBack();
  }
};

  useEffect(() => {
    if (selectedGameType && selectedPlayers !== null) {
      const filteredRooms = rooms.filter(
        (room) =>
          room.gameType === selectedGameType &&
          room.players === selectedPlayers &&
          room.gameVisible === "Private" || room.gameVisible==='Both'
      );
  
      // Get unique and sorted point values for the filtered rooms
      const pointValues = Array.from(
        new Set(filteredRooms.map((room) => room.gameOrPoint))
      ).sort((a, b) => a - b);
  
      setPointRange({ min: Math.min(...pointValues), max: Math.max(...pointValues) });
      setSelectedPointValue(pointValues.length ? pointValues[0] : null); // Set the first value as default
    }
  }, [selectedGameType, selectedPlayers, rooms]);
  

  const handleJoinRoom = () => {
  if (!joinRoomCode) {
    alert("Please enter a valid room code.");
    return;
  }
  const token = localStorage.getItem("token");
  const playerId = localStorage.getItem("playerId");

  if (!token || !playerId) {
    alert("Missing player credentials. Please log in again.");
    return;
  }

  if (!socket) {
    alert("Socket not connected yet. Please wait...");
    return;
  }
  const payload1 = { tableId: joinRoomCode, playerId:playerId };
  socket.emit("getPrivateRoomDetails", payload1);
console.log("📤 Emitting getPrivateRoomDetails:", payload1);

socket.once("getPrivateRoomDetails", (data) => {
  console.log("📥 Received getPrivateRoomDetails:", data);
  setTableId(data.tableId);
  setRoomID(data.roomId);

  // ✅ Now you have roomId, emit joinPrivateRoom here
  const payload = { tableId: joinRoomCode, roomId: data.roomId };

  console.log("📤 Emitting joinPrivateRoom:", payload);
  socket.emit("joinPrivateRoom", payload);
});

  socket.on("joinRoomMessage", (data) => {
    console.log("📥 Received:", data);

    if (data=="success") {
      console.log("✅ Successfully joined table:", data);

      // navigate(`/game/${joinRoomCode}`); // redirect to the game page
    }
     else {
      // alert(data.message || "Failed to join table");
    }
  });
    
  socket.on('playerObject',(data)=>{
  const defaultCards = [
  { cardIndex: 0, cardNumber: 0, cardTypeValue: 0, numberValue: 0 }
];
    console.log("📥 Received playerObject:", data);

    console.log(data[0].tableId);
    console.log(data[0].cards);
    setCards(data?.[0]?.cards?.length ? data[0].cards : defaultCards);
    setRoomID(data[0].tableId)
    setGameRoute(true)
  })

   socket.on('updateCards', (playerCards) => {
      console.log('Cards updated:', playerCards);
    });


    socket.on("waitingCountdown", (waitingTime) => {
  console.log("⏳ Countdown:", waitingTime);
  });

  socket.on('nextRoundTime',(time)=>{
    console.log("⏳ Countdown:", time);
  })
};

  return gameRoute ? (<GameRoom joinRoomCode={tableId} cardss={cards}/>

    
  ):<Box padding={3}>
      <Button variant="outlined" onClick={handleBack} style={{ marginBottom: "16px" }}>
        Back
      </Button>
      {step === 0 && (
        <div>
          <Typography variant="h4" gutterBottom>
            Select Mode
          </Typography>
          <Grid container spacing={2}>
            <Grid item>
              <Button variant="contained" onClick={() => setStep(1)}>
                Create Table
              </Button>
            </Grid>
            <Grid item>
              <Button variant="contained" onClick={() => setStep(3)}>
                Join Table
              </Button>
            </Grid>
          </Grid>
        </div>
      )}
      {step === 1 && (
        <div>
          <Typography variant="h4" gutterBottom>
            Select Game Type
          </Typography>
          <Grid container spacing={2}>
            {["Pool", "Point", "Deal","PointJockerLess","Bestof"].map((type) => (
              <Grid item key={type}>
                <Button
                  variant="contained"
                  onClick={() => {
                    setSelectedGameType(type);
                    setStep(2);
                  }}
                >
                  {type}
                </Button>
              </Grid>
            ))}
          </Grid>
        </div>
      )}

   {step === 3 && (
  <div>
    <Typography variant="h4" gutterBottom>
      Join Table
    </Typography>

    <TextField
      label="Room Code"
      value={joinRoomCode}
      onChange={(e) => setJoinRoomCode(e.target.value)}
      fullWidth
      sx={{ mb: 2 }}
    />

    <Button
      variant="contained"
      color="primary"
      onClick={handleJoinRoom}
    >
      Join
    </Button>
  </div>
)}
      {step === 2 && selectedGameType && (
        <div>
          <Typography variant="h4" gutterBottom>
            Configure {selectedGameType}
          </Typography>

          {/* Player Selection (Radio Buttons) */}
          {players.length > 0 ? (
            <Box marginBottom={2}>
              <Typography>Select Players:</Typography>
              <RadioGroup
                value={selectedPlayers}
                onChange={(e) => setSelectedPlayers(Number(e.target.value))}
              >
                {players.map((player) => (
                  <FormControlLabel
                    key={player}
                    value={player}
                    control={<Radio />}
                    label={`${player} Players`}
                  />
                ))}
              </RadioGroup>
            </Box>
          ) : (
            <Typography>No players available for this game type.</Typography>
          )}
          {/* Point Value Slider */}
         
          {(selectedGameType === "Point" ||selectedGameType === "PointJockerLess" )&&pointRange.min !== null && (
  <Box marginBottom={2}>
    <Typography>Select Point Value:</Typography>
    <Slider
      value={selectedPointValue || pointRange.min}
      step={null} // Disable intermediate steps
      min={pointRange.min}
      max={pointRange.max}
      marks={rooms
        .filter(
          (room) =>
            room.gameType === selectedGameType &&
            room.players === selectedPlayers
        )
        .map((room) => ({ value: room.entryFee, label: room.entryFee }))}
      onChange={(e, value) => setSelectedPointValue(value)}
      valueLabelDisplay="auto"
    />
  </Box>
)}
          {/* Pool Type Selection */}
          {selectedGameType === "Pool" && availablePoolTypes.length > 0 && (
            <Box marginBottom={2}>
              <Typography>Select Pool Type:</Typography>
              <ToggleButtonGroup
                value={poolType}
                exclusive
                onChange={(e, value) => setPoolType(value)}
              >
                {availablePoolTypes.map((type) => (
                  <ToggleButton key={type} value={type}>
                    Pool {type}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          )}

          {/* Deal Type Selection */}
          {(selectedGameType === "Deal") && availableDealTypes.length > 0 && (
            <Box marginBottom={2}>
              <Typography>Select Deal Type:</Typography>
              <ToggleButtonGroup
                value={dealType}
                exclusive
                onChange={(e, value) => setDealType(value)}
              >
                {availableDealTypes.map((type) => (
                  <ToggleButton key={type} value={type}>
                    Deal {type}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          )}

{(selectedGameType === "Bestof") && availableDealTypes.length > 0 && (
            <Box marginBottom={2}>
              <Typography>Select Deal Type:</Typography>
              <ToggleButtonGroup
                value={dealType}
                exclusive
                onChange={(e, value) => setDealType(value)}
              >
                {bestOfDealTypes.map((type) => (
                  <ToggleButton key={type} value={type}>
                    Deal {type}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          )}
          {/* Amount Selection (Slider & TextBox) */}
{(selectedGameType === "Pool" || selectedGameType === "Deal"||selectedGameType==="Bestof") && selectedPlayers && (
  <Box marginBottom={2}>
    <Typography>Select Entry Amount:</Typography>
    <Slider
      value={amount}
      step={null} // Only allow valid entry fee values
      min={Math.min(
        ...rooms
          .filter(
            (room) =>
              room.gameType === selectedGameType &&
              room.players === selectedPlayers &&
              (selectedGameType === "Deal"
                ? room.gameOrPoint === dealType
                : room.gameOrPoint === poolType)
          )
          .map((room) => room.entryFee)
      )}
      max={Math.max(
        ...rooms
          .filter(
            (room) =>
              room.gameType === selectedGameType &&
              room.players === selectedPlayers &&
              (selectedGameType === "Deal"
                ? room.gameOrPoint === dealType
                : room.gameOrPoint === poolType)
          )
          .map((room) => room.entryFee)
      )}
      marks={rooms
        .filter(
          (room) =>
            room.gameType === selectedGameType &&
            room.players === selectedPlayers &&
            (selectedGameType === "Deal"
              ? room.gameOrPoint === dealType
              : room.gameOrPoint === poolType)
        )
        .map((room, index, arr) => ({
          value: room.entryFee,
          label: arr.length > 10 && index % 2 === 0 ? `₹${room.entryFee}` : '', // Reduce displayed marks for larger arrays
        }))}
      onChange={(e, value) => setAmount(value)}
      valueLabelDisplay="auto"
      sx={{
        "& .MuiSlider-markLabel": {
          transform: "rotate(45deg)", // Rotate the mark labels
          whiteSpace: "nowrap",
          marginTop: "12px",
        },
      }}
    />
    <TextField
      label="Amount"
      variant="outlined"
      value={amount}
      onChange={(e) => {
        const newValue = Number(e.target.value);
        const validValues = rooms
          .filter(
            (room) =>
              room.gameType === selectedGameType &&
              room.players === selectedPlayers &&
              (selectedGameType === "Deal"
                ? room.gameOrPoint === dealType
                : room.gameOrPoint === poolType)
          )
          .map((room) => room.entryFee);
        if (validValues.includes(newValue)) {
          setAmount(newValue);
        }
      }}
      fullWidth
      style={{ marginTop: "8px" }}
    />
  </Box>
)}
          {/* Start Game Button */}
          <Button variant="contained" onClick={handleCreateGame}>
      Start Game
    </Button>
        </div>
      )}
    </Box>
};
export default PrivateGame;