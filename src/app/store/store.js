import { createContext, useContext } from "react";
import MovieStore from "./movieStore";
import SeasonStore from "./seasonStore";

export const store = new MovieStore();
export const seasonStore = new SeasonStore();

export const StoreContext = createContext(store);
export const SeasonContext = createContext(seasonStore);

export function useStore(){
    return useContext(StoreContext);
}

export function useSeason(){
    return useContext(SeasonContext);
}