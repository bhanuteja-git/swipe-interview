import { configureStore, combineReducers } from '@reduxjs/toolkit'
import sessionReducer from './sessionSlice'
import { persistStore, persistReducer } from 'redux-persist'
import storage from 'redux-persist/lib/storage'

const rootReducer = combineReducers({ session: sessionReducer })
const persistConfig = { key: 'root', storage, whitelist: ['session'] }
const persisted = persistReducer(persistConfig, rootReducer)

export const store = configureStore({ reducer: persisted, middleware: (g) => g() })
export const persistor = persistStore(store)
