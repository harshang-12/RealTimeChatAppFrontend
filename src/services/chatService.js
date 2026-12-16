import { api } from "@/lib/api";

export const chatService = {
  async getMessages(friendId, page = 1, limit = 20) {
    const { data } = await api.get(`/chats/${friendId}?page=${page}&limit=${limit}`);
    return data;
  },

  async uploadAttachment(file) {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await api.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async updateChatSettings(friendId, payload) {
    const { data } = await api.put(`/chats/${friendId}/settings`, payload);
    return data;
  },

  async uploadChatBackground(friendId, file) {
    const { fileUrl } = await chatService.uploadAttachment(file);
    return chatService.updateChatSettings(friendId, { chatBackground: fileUrl });
  },

  async flushImmediate(friendId) {
    const { data } = await api.post(`/chats/${friendId}/flush-immediate`);
    return data;
  },
};
