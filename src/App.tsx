import React from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import Home from './pages/Home';
import Feed from './pages/Feed';
import Profile from './pages/Profile';
import CustomCursor from './components/CustomCursor';
import MusicPlayer from './components/MusicPlayer';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      {/* @ts-expect-error key is required by AnimatePresence but missing in RoutesProps */}
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/feed" element={<Feed />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <Router>
      <CustomCursor />
      <MusicPlayer />
      <AnimatedRoutes />
    </Router>
  );
}
