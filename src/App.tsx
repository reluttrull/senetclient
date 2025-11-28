import { useRef, useState } from 'react'
import * as signalR from "@microsoft/signalr"
import './App.css'

function App() {
  const serverUrl:string = 'https://localhost:7019';
  const userId = useRef("");
  const [userName, setUserName] = useState("");
  const [opponentUserName, setOpponentUserName] = useState("");
  const [sticksValue, setSticksValue] = useState(0);

  function requestJoinGame() {
    fetch(`${serverUrl}/game/requestjoingame`, { credentials: 'include' })
      .then((response) => response.json())
      .then((data) => {
        console.log(data);
        userId.current = data.userId;
        setUserName(data.userName);
        connectSignalR(data.userId);
      });
  }

  async function connectSignalR(id: string) {
    if (!id) {
      console.warn("connectSignalR called without id");
      return;
    }

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${serverUrl}/notifications`, { withCredentials: true })
      .withAutomaticReconnect()
      .build();

    // receive match info from server
    connection.on("MatchFound", (message) => {
      console.log("Message from SignalR hub: matched with opponent", message);
      if (message.playerWhite?.userId == id) setOpponentUserName(message.playerBlack?.userName);
      else setOpponentUserName(message.playerWhite?.userName);
    });
    // receive board state updates from server
    connection.on("BoardUpdated", (message) => {
      console.log("Message from SignalR hub: game board updated", message);
      setSticksValue(message.sticksValue);
    });

    try {
      await connection.start();
      console.log("SignalR connected with userId:", id);
    } catch (err) {
      console.error("Failed to start or register SignalR connection", err);
    }

    return async () => {
      await connection.stop();
    };
  }

  return (
    <>
      <button onClick={requestJoinGame}>Find match</button>
      <div>My username: {userName}</div>
      <div>Opponent's username: {opponentUserName}</div>
      <div>Last roll: {sticksValue}</div>
    </>
  )
}

export default App
