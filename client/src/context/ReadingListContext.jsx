import { createContext, useEffect, useReducer } from "react";

const STORAGE_KEY = "readingList";

export const ReadingListContext = createContext();

function readingListReducer(state, action) {
  switch (action.type) {
    case "ADD_BOOK":
      if (state.some((b) => b.id === action.payload.id)) return state;
      return [...state, action.payload];
    case "REMOVE_BOOK":
      return state.filter((b) => b.id !== action.payload);
    case "CLEAR_LIST":
      return [];
    default:
      return state;
  }
}

function loadInitialState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    [],
    loadInitialState,
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList));
    } catch {
      // storage unavailable or full; the in-memory list still works
    }
  }, [readingList]);

  return (
    <ReadingListContext.Provider value={{ readingList, dispatch }}>
      {children}
    </ReadingListContext.Provider>
  );
}
