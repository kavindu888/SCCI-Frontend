// Must match Services/ServiceModule.cs in the API.
export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Online Slip'];
export const CONTRIBUTION_TYPES = ['Sponsorship', 'Volunteering', 'Programme participation', 'Donation', 'Other'];

export const SERVICE_PAGE_SIZES = [10, 20, 50];

export const lkr = (value) =>
  value === null || value === undefined ? '' : `LKR ${Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
