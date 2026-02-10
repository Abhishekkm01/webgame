import React, { useState } from "react";
import { Box, Button, Grid, Typography } from "@mui/material";
import PrivateGame from "./PrivateGame";


// Game mode configuration
const gameModes = [
  { name: "Private Table", visibility: "Private" },
 
];

const Home = () => {
  const [gameMode, setGameMode] = useState(null); // Track selected game mode

  // Render buttons for game mode selection
  const renderGameModes = () => (
    <Grid container spacing={3}>
      {gameModes.map((mode) => (
        <Grid item key={mode.name}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setGameMode(mode)}
          >
            {mode.name}
          </Button>
        </Grid>
      ))}
    </Grid>
  );

  return (
    <Box padding={3}>
      
          <PrivateGame onBack={() => setGameMode(null)} />
    </Box>
  );
};

export default Home;
