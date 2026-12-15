// src/Components/AppLayout.js
import React, { useEffect } from "react";
import { Box, Flex, useBreakpointValue } from "@chakra-ui/react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "./Sidebar";
import Chat from "../Pages/Chat/Chat";
import RequestSender from "../Pages/RequestSender/RequestSender";
import RequestReceiver from "../Pages/RequestReceiver/RequestReceiver";
import { useUser } from "./Context/UserContext";
import axios from "axios";
import Profile from "../Pages/Profile/profile";


const apiUrl = import.meta.env.VITE_API_URL;
const MotionBox = motion(Box);

const AppLayout = () => {
  const isMobile = useBreakpointValue({ base: true, md: false });

  const { token, setToken, setUser, ischatsection } = useUser();
  const { key } = useLocation();
  const navigate = useNavigate();
  const fetchUser = async () => {
    if (!token) {
      setUser(null);
      navigate("/login", { replace: true });
      return;
    }

    try {
      const response = await axios.get(`${apiUrl}/user/me`, {
        withCredentials: true,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("user" , response.data);
      

      setUser(response.data);

    } catch (err) {
      console.error(err);
      setToken(null);
      setUser(null);
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    fetchUser();
  }, [token, key, navigate]);

  return (
    <Flex
      direction="column"
      height="100vh"
      bg="brand.50"
      overflow="hidden"
    >
      {isMobile && !ischatsection && <Sidebar position="top" />}

      {/* Main Content */}
      <Flex
        flex="1"
        overflow="hidden"
        height={ischatsection && isMobile ? "100vh" : "auto"}
      >
        <AnimatePresence initial={false}>
          {!isMobile && (
            <MotionBox
              key="sidebar"
              initial={{ x: -250, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -250, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Sidebar position="left" />
            </MotionBox>
          )}
        </AnimatePresence>

        <Box
          flex="1"
          p={0}
          overflowY="auto"
          height={ischatsection && isMobile ? "100vh" : "auto"}
        >
          <Routes>
            <Route path="chat" element={<Chat />} />
            <Route path="request-receiver" element={<RequestReceiver />} />
            <Route path="request-sender" element={<RequestSender />} />
            <Route path="user-profile" element={<Profile />} />
          </Routes>
        </Box>
      </Flex>

      {/* Bottom Navigation for Mobile */}
      <AnimatePresence>
        {isMobile && !ischatsection && (
          <MotionBox
            key="bottom-nav"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Sidebar position="bottom" />
          </MotionBox>
        )}
      </AnimatePresence>
    </Flex>
  );
};

export default AppLayout;
