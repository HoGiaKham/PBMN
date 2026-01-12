export type InvoiceItemResult = {
	id: string;
	success: boolean;
	message?: string;
};

export type GroupTaskResult = {
	successOrders: InvoiceItemResult[];
	failedOrders: InvoiceItemResult[];
};
