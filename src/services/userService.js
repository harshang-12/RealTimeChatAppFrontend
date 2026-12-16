import { api } from "@/lib/api";

export const userService = {
  async getMe() {
    const { data } = await api.get("/user/me");
    return data;
  },

  async getUserProfile(userId) {
    const { data } = await api.get(`/user/profile/${userId}`);
    return data;
  },

  async updateProfile(payload) {
    const { data } = await api.put("/user/update", payload);
    return data?.user ?? data;
  },

  async updateChatSettings(payload) {
    const { data } = await api.put("/user/chat-settings", payload);
    return data?.user ?? data;
  },

  async uploadChatBackground(file) {
    const formData = new FormData();
    formData.append("file", file);
    const { data: uploadRes } = await api.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return userService.updateChatSettings({ chatBackground: uploadRes.fileUrl });
  },

  async uploadAvatar(file) {
    const formData = new FormData();
    formData.append("file", file);
    const { data: uploadRes } = await api.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const updated = await userService.updateProfile({ avatar: uploadRes.fileUrl });
    return updated;
  },

  async getFriends() {
    const { data } = await api.get("/user/friends");
    return data;
  },

  async discoverUsers({ search = "", filter = "all", page = 1, limit = 12 } = {}) {
    const { data } = await api.get("/user/discover", {
      params: { search, filter, page, limit },
    });
    return data;
  },

  async sendFriendRequest(receiverId) {
    const { data } = await api.post("/user/send-request", { receiverId });
    return data;
  },

  async cancelFriendRequest(receiverId) {
    const { data } = await api.post("/user/cancel-request", { receiverId });
    return data;
  },

  async getReceivedRequests() {
    const { data } = await api.get("/user/received-requests");
    return data;
  },

  async acceptFriendRequest(senderId) {
    const { data } = await api.post("/user/accept-request", { senderId });
    return data;
  },

  async declineFriendRequest(senderId) {
    const { data } = await api.post("/user/decline-request", { senderId });
    return data;
  },

  async removeFriend(friendId) {
    const { data } = await api.post("/user/remove-friend", { friendId });
    return data;
  },
};
