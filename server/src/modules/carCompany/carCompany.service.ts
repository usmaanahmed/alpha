import * as carCompanyRepository from "./carCompany.repository.js";

// GET /api/car-companies
export async function getCompanies(organizationId: string) {
  return carCompanyRepository.findCompanies(organizationId);
}

// POST /api/car-companies
// If the company is already saved (any capital / small letters), we return the
// saved one instead of making a copy.
export async function addCompany(organizationId: string, name: string) {
  const cleanName = name.trim().replace(/\s+/g, " ");
  const nameKey = cleanName.toLowerCase();

  const existing = await carCompanyRepository.findCompanyByKey(organizationId, nameKey);

  if (existing) {
    return existing;
  }

  return carCompanyRepository.insertCompany(organizationId, cleanName, nameKey);
}
