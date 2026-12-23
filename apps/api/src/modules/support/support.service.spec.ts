import { ForbiddenException } from "@nestjs/common";
import { SupportService } from "./support.service";

describe("SupportService", () => {
  it("hides internal notes from regular requesters", async () => {
    const prisma = {
      supportTicket: {
        findFirst: jest.fn().mockResolvedValue({
          id: "ticket-1",
          companyId: "company-1",
          requesterUserId: "user-1",
          notes: [
            { id: "public", internal: false, body: "public" },
            { id: "internal", internal: true, body: "internal" }
          ],
          attachments: []
        })
      }
    };
    const service = new SupportService(prisma as any, {} as any);
    const ticket = await service.visibleTicket({ id: "user-1", companyId: "company-1", employeeId: "employee-1", email: "u@example.com", role: "EMPLOYEE" as any }, "ticket-1");

    expect(ticket.notes).toHaveLength(1);
    expect(ticket.notes[0].id).toBe("public");
  });

  it("rejects non-HR users reading another user's ticket", async () => {
    const prisma = {
      supportTicket: {
        findFirst: jest.fn().mockResolvedValue({ id: "ticket-1", companyId: "company-1", requesterUserId: "other", notes: [], attachments: [] })
      }
    };
    const service = new SupportService(prisma as any, {} as any);

    await expect(service.visibleTicket({ id: "user-1", companyId: "company-1", employeeId: "employee-1", email: "u@example.com", role: "EMPLOYEE" as any }, "ticket-1")).rejects.toThrow(ForbiddenException);
  });
});
