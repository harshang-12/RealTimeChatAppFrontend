// src/Components/Sidebar.js
import React from "react";
import {
  Flex,
  IconButton,
  Text,
  VStack,
  HStack,
  useColorModeValue,
  Button,
  useToast,
  Avatar,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
} from "@chakra-ui/react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { FaComments, FaInbox, FaPaperPlane, FaUser, FaSignOutAlt, FaArrowLeft } from "react-icons/fa";
import axios from "axios";
import { useUser } from "./Context/UserContext";


const MotionVStack = motion(VStack);
const MotionFlex = motion(Flex);

const desktopMenuItems = [
  { to: "/app/chat", icon: FaComments, label: "Chat" },
  { to: "/app/request-receiver", icon: FaInbox, label: "Receiver" },
  { to: "/app/request-sender", icon: FaPaperPlane, label: "Sender" },
  { to: "/app/user-profile", icon: FaUser, label: "Profile" },
];

const mobileBottomItems = [
  { to: "/app/chat", icon: FaComments, label: "Chat" },
  { to: "/app/request-receiver", icon: FaInbox, label: "Receiver" },
  { to: "/app/request-sender", icon: FaPaperPlane, label: "Sender" },
];

const Sidebar = ({ position }) => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const bg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("brand.100", "brand.700");
  const activeColor = useColorModeValue("brand.500", "brand.200");
  const hoverBg = useColorModeValue("brand.50", "brand.700");
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const cancelRef = React.useRef();

  const { user, token, setToken, setUser } = useUser();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await axios.post(
        `${apiUrl}/logout`,
        {},
        {
          withCredentials: true,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      );
    } catch (err) {
      console.error("Logout failed", err);
      toast({
        title: "Session cleared locally",
        description: "Server logout failed, but you have been signed out on this device.",
        status: "warning",
        duration: 2500,
        isClosable: true,
      });
    } finally {
      setIsLoggingOut(false);
      setIsLogoutOpen(false);
      setUser(null);
      setToken(null);
      navigate("/login", { replace: true });
    }
  };

  // Left Sidebar (Desktop)
  if (position === "left") {
    return (
      <MotionVStack
        as="nav"
        bg={bg}
        borderRight="1px"
        borderColor={borderColor}
        w="220px"
        minH="100vh"
        spacing={4}
        p={4}
        align="stretch"
        initial={{ x: -250, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -250, opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Text fontSize="xl" fontWeight="bold" mb={4}>{user?.username}</Text>
        {desktopMenuItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              color: isActive ? activeColor : "inherit",
              textDecoration: "none",
            })}
          >
            <HStack
              as={motion.div}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              spacing={3}
              p={2}
              rounded="md"
              _hover={{ bg: hoverBg }}
            >
              <Icon size="20" />
              <Text fontWeight="medium">{label}</Text>
            </HStack>
          </NavLink>
        ))}
        <Button
          leftIcon={<FaSignOutAlt />}
          mt="auto"
          colorScheme="red"
          variant="outline"
          onClick={() => setIsLogoutOpen(true)}
        >
          Logout
        </Button>
        <AlertDialog
          isOpen={isLogoutOpen}
          leastDestructiveRef={cancelRef}
          onClose={() => !isLoggingOut && setIsLogoutOpen(false)}
          isCentered
        >
          <AlertDialogOverlay>
            <AlertDialogContent>
              <AlertDialogHeader fontSize="lg" fontWeight="bold">
                Confirm Logout
              </AlertDialogHeader>
              <AlertDialogBody>
                Are you sure you want to logout?
              </AlertDialogBody>
              <AlertDialogFooter>
                <Button ref={cancelRef} onClick={() => setIsLogoutOpen(false)} isDisabled={isLoggingOut}>
                  Cancel
                </Button>
                <Button colorScheme="red" onClick={handleLogout} ml={3} isLoading={isLoggingOut} loadingText="Logging out...">
                  Logout
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>
      </MotionVStack>
    );
  }

  // Top Navbar (Mobile)
  if (position === "top") {
    const isChatHome = location.pathname === "/app/chat";

    return (
      <MotionFlex
        as="header"
        bg={bg}
        borderBottom="1px"
        borderColor={borderColor}
        justify="space-between"
        align="center"
        p={3}
        position="sticky"
        top="0"
        zIndex="20"
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -30, opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        <HStack spacing={3}>
          {!isChatHome && (
            <IconButton
              aria-label="Back"
              icon={<FaArrowLeft />}
              variant="ghost"
              onClick={() => navigate("/app/chat")}
            />
          )}
          <Text
            fontWeight="bold"
            fontSize="lg"
            cursor="pointer"
            onClick={() => navigate("/app/chat")}
          >
            Chat App
          </Text>
        </HStack>

        <HStack
          spacing={2}
          cursor="pointer"
          onClick={() => navigate("/app/user-profile")}
        >
          <Avatar size="sm" name={user?.username} />
          <Text fontSize="sm" fontWeight="medium">Profile</Text>
        </HStack>
      </MotionFlex>
    );
  }

  // Bottom Navbar (Mobile)
  return (
    <MotionFlex
      as="nav"
      bg={bg}
      borderTop="1px"
      borderColor={borderColor}
      justify="space-around"
      align="center"
      p={2}
      position="fixed"
      bottom="0"
      left="0"
      right="0"
      zIndex="10"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 80, opacity: 0 }}
      transition={{ duration: 0.25 }}
    >

      
      {mobileBottomItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          style={({ isActive }) => ({
            color: isActive ? activeColor : "inherit",
            textDecoration: "none",
          })}
        >
          <VStack spacing={0}>
            <IconButton
              as={motion.button}
              aria-label={label}
              icon={<Icon />}
              variant="ghost"
              fontSize="20px"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            />
            <Text fontSize="xs">{label}</Text>
          </VStack>
        </NavLink>
      ))}
    </MotionFlex>
  );
};

export default Sidebar;
