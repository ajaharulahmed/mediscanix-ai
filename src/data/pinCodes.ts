// Local PIN code → city/area lookup. NO external API calls.
// Covers a curated set of common Indian PIN codes. Extend as needed.

export const PIN_CODE_MAP: Record<string, string> = {
  // Maharashtra
  "400001": "Mumbai, Maharashtra",
  "400050": "Bandra, Mumbai",
  "400070": "Kurla, Mumbai",
  "411001": "Pune, Maharashtra",
  "411014": "Viman Nagar, Pune",
  "440001": "Nagpur, Maharashtra",
  // Delhi NCR
  "110001": "Connaught Place, New Delhi",
  "110011": "Rashtrapati Bhavan, New Delhi",
  "110019": "Kalkaji, New Delhi",
  "110085": "Rohini, New Delhi",
  "201301": "Noida, Uttar Pradesh",
  "122001": "Gurugram, Haryana",
  // Karnataka
  "560001": "Bengaluru, Karnataka",
  "560034": "Koramangala, Bengaluru",
  "560066": "Whitefield, Bengaluru",
  "575001": "Mangaluru, Karnataka",
  // Tamil Nadu
  "600001": "Chennai, Tamil Nadu",
  "600040": "Anna Nagar, Chennai",
  "641001": "Coimbatore, Tamil Nadu",
  "625001": "Madurai, Tamil Nadu",
  // Telangana / Andhra
  "500001": "Hyderabad, Telangana",
  "500032": "Gachibowli, Hyderabad",
  "520001": "Vijayawada, Andhra Pradesh",
  "530001": "Visakhapatnam, Andhra Pradesh",
  // West Bengal
  "700001": "Kolkata, West Bengal",
  "700016": "Park Street, Kolkata",
  "700091": "Salt Lake, Kolkata",
  "734001": "Siliguri, West Bengal",
  // Assam / Northeast
  "781001": "Guwahati, Assam",
  "785001": "Jorhat, Assam",
  "788001": "Silchar, Assam",
  "793001": "Shillong, Meghalaya",
  // Uttar Pradesh
  "226001": "Lucknow, Uttar Pradesh",
  "208001": "Kanpur, Uttar Pradesh",
  "221001": "Varanasi, Uttar Pradesh",
  "282001": "Agra, Uttar Pradesh",
  // Rajasthan
  "302001": "Jaipur, Rajasthan",
  "342001": "Jodhpur, Rajasthan",
  "313001": "Udaipur, Rajasthan",
  // Gujarat
  "380001": "Ahmedabad, Gujarat",
  "395001": "Surat, Gujarat",
  "390001": "Vadodara, Gujarat",
  // Punjab / Haryana / J&K
  "141001": "Ludhiana, Punjab",
  "143001": "Amritsar, Punjab",
  "160001": "Chandigarh",
  "180001": "Jammu, J&K",
  "190001": "Srinagar, J&K",
  // MP / Chhattisgarh
  "452001": "Indore, Madhya Pradesh",
  "462001": "Bhopal, Madhya Pradesh",
  "482001": "Jabalpur, Madhya Pradesh",
  "492001": "Raipur, Chhattisgarh",
  // Bihar / Jharkhand / Odisha
  "800001": "Patna, Bihar",
  "823001": "Gaya, Bihar",
  "834001": "Ranchi, Jharkhand",
  "831001": "Jamshedpur, Jharkhand",
  "751001": "Bhubaneswar, Odisha",
  "753001": "Cuttack, Odisha",
  // Kerala
  "682001": "Kochi, Kerala",
  "695001": "Thiruvananthapuram, Kerala",
  "673001": "Kozhikode, Kerala",
};

export function lookupPin(pin: string): string {
  const clean = (pin || "").trim();
  return PIN_CODE_MAP[clean] || "";
}

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] as const;
export const GENDERS = ["Male", "Female", "Other"] as const;
