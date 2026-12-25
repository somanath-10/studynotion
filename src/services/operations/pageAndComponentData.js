import { apiConnector } from "../apiconnector";
import { catalogData } from "../apis";

export async function getCatalogaPageData(categoryId) {
  const { data } = await apiConnector("POST", catalogData.CATALOGPAGEDATA_API, { categoryId });
  if (!data.success) throw new Error(data.message || "Could not load the catalog");
  return data;
}
