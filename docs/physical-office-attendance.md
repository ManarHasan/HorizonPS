# Physical Office Attendance MVP

Sprint 4 adds physical-office attendance validation while preserving the existing HorizonPS attendance workflow.

## Behavior

- Branches can be configured as physical offices with address, coordinates, allowed radius, IP hints, and Wi-Fi hints.
- Employee office assignment uses the existing `Employee.branchId`.
- Check-in and check-out accept optional browser geolocation.
- Validation is a soft flag: employees are not blocked from clocking in or out.
- HR sees exceptions such as outside radius, missing location, no assigned office, inactive office, or IP mismatch.
- HR corrections remain audited and can include an office exception note.

## Validation Limits

- Browser web apps cannot reliably read Wi-Fi SSID/BSSID, so Wi-Fi hints are informational admin metadata only.
- Browser GPS accuracy depends on device, permission, network, and operating system behavior.
- IP checks are approximate and depend on proxy/load balancer configuration. The API reads `x-forwarded-for` when present.
- Office validation metadata is snapshotted on the attendance record at check-in/check-out time.

## Admin Setup

1. Open company settings.
2. Create or edit a branch.
3. Enable physical office.
4. Add office coordinates and allowed radius.
5. Optionally add comma-separated IP/CIDR hints and Wi-Fi hints.
6. Enable attendance validation.
7. Assign employees to the branch.

## QA Checklist

- Check in with browser location allowed and inside the configured radius.
- Check in with browser location denied and confirm `NO_LOCATION` appears for HR.
- Check in outside the configured radius and confirm `OUTSIDE_RADIUS` appears for HR.
- Confirm HR can filter attendance by office validation status.
- Confirm HR can add an office exception note during correction.
- Confirm monthly attendance export includes office validation status and distance.
