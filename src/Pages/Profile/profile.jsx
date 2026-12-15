
import React, { useEffect, useState } from "react";
import {
  Box, Avatar, Text, Input, IconButton, VStack, HStack,
  Button, useColorModeValue, Select, Spinner, Flex, useBreakpointValue, useToast
} from "@chakra-ui/react";
import { EditIcon } from "@chakra-ui/icons";
import axios from "axios";
import { useUser } from "../../Components/Context/UserContext";
import { useParams, useNavigate } from "react-router-dom";

const Profile = () => {
  const { user, token, setUser, setToken } = useUser();
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const isMobile = useBreakpointValue({ base: true, md: false });

  const [editing, setEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    bio: "",
    status: "",
  });

  const [avatarPreview, setAvatarPreview] = useState("");
  const fileInput = React.useRef();
  const apiUrl = import.meta.env.VITE_API_URL;

  useEffect(() => {
    if (!id && user) {
      setProfile({
        name: user.name || "",
        bio: user.bio || "",
        status: user.status || "",
      });
    }
  }, [user, id]);

  const handleUpdateProfile = async () => {
    setIsUpdating(true);
    try {
      const res = await axios.put(
        `${apiUrl}/user/update`,
        profile,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Handle both response shapes: { user: {...} } and {...userFields}
      const updatedUser = res?.data?.user ?? res?.data;
      if (updatedUser && typeof updatedUser === "object") {
        setUser(updatedUser);
        setProfile({
          name: updatedUser.name || "",
          bio: updatedUser.bio || "",
          status: updatedUser.status || "",
        });
      }

      setEditing(false);
      toast({
        title: "Profile updated",
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch (err) {
      console.error("Profile update failed", err);
      toast({
        title: "Failed to update profile",
        description: err.response?.data?.message || "Please try again.",
        status: "error",
        duration: 2500,
        isClosable: true,
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAvatarPreview(URL.createObjectURL(file));
    const fd = new FormData();
    fd.append("avatar", file);

    const res = await axios.post(`${apiUrl}/user/upload-avatar`, fd, {
      headers: { Authorization: `Bearer ${token}` },
    });

    setUser({ ...user, avatar: res.data.avatar });
  };

  const handleLogout = async () => {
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
      setUser(null);
      setToken(null);
      navigate("/login", { replace: true });
    }
  };

  const bg = useColorModeValue("brand.50", "brand.800");

  if (!user) {
    return (
      <Flex h="100vh" align="center" justify="center" bg={bg}>
        <Spinner size="xl" color="brand.500" />
      </Flex>
    );
  }

  return (
    <Box w="full" p={5} bg={bg} h="100vh">
      <VStack spacing={4} maxW="500px">

        {/* Avatar */}
        <Avatar
          src={avatarPreview || `${import.meta.env.VITE_UPLOAD_URL}${user.avatar}`}
          size="2xl"
          cursor="pointer"
          onClick={() => fileInput.current?.click()}
        />
        <input hidden type="file" ref={fileInput} accept="image/*" onChange={handleAvatarUpload} />

        {/* Username */}
        <Text fontSize="2xl" fontWeight="bold">@{user.username}</Text>

        {/* Name */}
        {editing ? (
          <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        ) : (
          <Text fontSize="xl">{profile.name || "No Name"}</Text>
        )}

        {/* Email */}
        <Text fontSize="md" color="brand.500">{user.email}</Text>

        {/* Status */}
        {editing ? (
          <Select value={profile.status} onChange={(e) => setProfile({ ...profile, status: e.target.value })}>
            <option value="online">Online</option>
            <option value="away">Away</option>
            <option value="busy">Busy</option>
            <option value="offline">Offline</option>
          </Select>
        ) : (
          <Text fontWeight="bold" color="brand.500">{profile.status}</Text>
        )}

        {/* Bio */}
        {editing ? (
          <Input value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
        ) : (
          <Text textAlign="center">{profile.bio || "No bio added"}</Text>
        )}

        {/* Buttons */}
        {editing ? (
          <HStack>
            <Button colorScheme="blue" onClick={handleUpdateProfile} isLoading={isUpdating} loadingText="Saving...">Save</Button>
            <Button variant="ghost" onClick={() => setEditing(false)} isDisabled={isUpdating}>Cancel</Button>
          </HStack>
        ) : (
          <IconButton icon={<EditIcon />} colorScheme="blue" onClick={() => setEditing(true)} />
        )}

        {isMobile && (
          <Button colorScheme="blue" variant="outline" w="full" onClick={handleLogout}>
            Logout
          </Button>
        )}
      </VStack>
    </Box>
  );
};

export default Profile;
