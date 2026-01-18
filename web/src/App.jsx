import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Nav from './components/Nav';
import PrivateRoute from './components/PrivateRoute';

import Home from './pages/Home';
import JoinHub from './pages/JoinHub';
import JoinMember from './pages/JoinMember';
import JoinMerchant from './pages/JoinMerchant';
import JoinDropperWalking from './pages/JoinDropperWalking';
import JoinDropperBike from './pages/JoinDropperBike';
import JoinDriver from './pages/JoinDriver';
import MembersRideShare from './pages/MembersRideShare';
import MembersCarRentals from './pages/MembersCarRentals';
import CreatorLogin from './pages/CreatorLogin';
import CreatorDashboard from './pages/CreatorDashboard';
import Legal from './pages/Legal';

export default function App() {
  return (
    <>
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/join" element={<JoinHub />} />
        <Route path="/join/member" element={<JoinMember />} />
        <Route path="/join/merchant" element={<JoinMerchant />} />
        <Route path="/join/dropper/walking" element={<JoinDropperWalking />} />
        <Route path="/join/dropper/bike" element={<JoinDropperBike />} />
        <Route path="/join/driver" element={<JoinDriver />} />
        <Route path="/members/rideshare" element={<MembersRideShare />} />
        <Route path="/members/car-rentals" element={<MembersCarRentals />} />
        <Route path="/creator/login" element={<CreatorLogin />} />
        <Route path="/creator/dashboard" element={
          <PrivateRoute requiredRole="creator">
            <CreatorDashboard />
          </PrivateRoute>
        } />
        <Route path="/legal" element={<Legal />} />
      </Routes>
    </>
  );
}
