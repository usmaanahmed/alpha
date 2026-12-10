import type { Request, Response } from "express";
import * as carCompanyService from "./carCompany.service.js";

export async function getCompanies(request: Request, response: Response) {
  const data = await carCompanyService.getCompanies(String(request.user?.organizationId));
  return response.status(200).json({ success: true, data: data });
}

export async function addCompany(request: Request, response: Response) {
  const company = await carCompanyService.addCompany(
    String(request.user?.organizationId),
    request.body.name
  );
  return response.status(201).json({ success: true, message: "Company added", data: company });
}
