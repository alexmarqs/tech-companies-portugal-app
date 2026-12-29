import { emailService } from "@tech-companies-portugal/email";
import { createPlunkMailService } from "../services/mail/plunk-mail-service";

export const mailService = createPlunkMailService({ emailService });
