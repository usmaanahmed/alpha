import { CarCompany } from "./carCompany.model.js";

// All the companies of one organization, in A-Z order.
export async function findCompanies(organizationId: string) {
  return CarCompany.find({ organization: organizationId }).sort({ name: 1 }).lean();
}

export async function findCompanyByKey(organizationId: string, nameKey: string) {
  return CarCompany.findOne({ organization: organizationId, nameKey: nameKey }).lean();
}

export async function insertCompany(organizationId: string, name: string, nameKey: string) {
  return CarCompany.create({ organization: organizationId, name: name, nameKey: nameKey });
}
