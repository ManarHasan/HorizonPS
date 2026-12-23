import { BadRequestException } from "@nestjs/common";
import { NotificationsController } from "./notifications.controller";

describe("NotificationsController", () => {
  const prisma = {
    notification: {
      findMany: jest.fn(async () => []),
      count: jest.fn(async () => 0),
      updateMany: jest.fn(async () => ({ count: 2 }))
    }
  };
  const controller = new NotificationsController(prisma as any);

  const user: any = {
    id: "user-1",
    companyId: "company-1",
    role: "OWNER"
  };

  beforeEach(() => jest.clearAllMocks());

  it("lists current user notifications with unread count", async () => {
    const result = await controller.list(user, { unreadOnly: "true" });
    expect(result.data.unreadCount).toBe(0);
    expect(prisma.notification.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ companyId: "company-1", userId: "user-1", readAt: null })
    }));
  });

  it("marks current user notifications read", async () => {
    const result = await controller.markRead(user, { ids: ["n1", "n2"] });
    expect(result.data.count).toBe(2);
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: { in: ["n1", "n2"] } })
    }));
  });

  it("builds English and Arabic WhatsApp helper links", async () => {
    const result = await controller.whatsAppLink({
      phone: "+972 50 123 4567",
      template: "interview_invite",
      language: "ar",
      name: "Sam",
      role: "Developer"
    });
    expect(result.data.phone).toBe("972501234567");
    expect(result.data.message).toContain("Sam");
    expect(result.data.message).toContain("Developer");
    expect(result.data.url).toContain("https://wa.me/972501234567");
  });

  it("rejects notification access without company context", async () => {
    await expect(controller.list({ ...user, companyId: null }, {})).rejects.toBeInstanceOf(BadRequestException);
  });
});
