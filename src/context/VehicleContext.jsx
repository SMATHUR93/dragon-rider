import { createContext, useContext, useRef } from 'react';
import { DEFAULT_VEHICLE_ID, DEFAULT_SKIN_ID } from '../constants/vehicles';

const VehicleContext = createContext(null);

export function VehicleProvider({ children }) {
  // Ref not state — frozen at game start, never triggers re-renders
  const selectionRef = useRef({ vehicleId: DEFAULT_VEHICLE_ID, skinId: DEFAULT_SKIN_ID });
  return <VehicleContext.Provider value={selectionRef}>{children}</VehicleContext.Provider>;
}

export const useVehicle = () => useContext(VehicleContext);
