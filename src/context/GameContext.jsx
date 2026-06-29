import { createContext, useContext, useRef } from 'react';
import { makeInitialGame } from '../constants/gameConfig';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const gameRef = useRef(makeInitialGame());
  return <GameContext.Provider value={gameRef}>{children}</GameContext.Provider>;
}

export const useGame = () => useContext(GameContext);
