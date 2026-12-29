CREATE TABLE [dbo].[Invoices] (
    [Id] INT IDENTITY(1,1) NOT NULL,
    [Customer Name] NVARCHAR(100),
    [Amount] DECIMAL(18, 2) NOT NULL DEFAULT (0),
    PRIMARY KEY CLUSTERED ([Id])
);
GO
CREATE OR ALTER PROCEDURE dbo.usp_PayInvoice @InvoiceId INT, @By NVARCHAR(50) = 'system'
AS
BEGIN
    UPDATE Invoices SET Amount = 0 WHERE Id = @InvoiceId;
    IF @@ROWCOUNT = 0
    BEGIN
        INSERT INTO PaymentErrors (InvoiceId, CreatedBy) VALUES (@InvoiceId, @By);
    END
    EXEC dbo.usp_Audit @InvoiceId;
END;

WITH paid AS (SELECT customer_id, SUM(amount) AS s FROM payments GROUP BY customer_id)
SELECT c.name, p.s FROM clients c LEFT JOIN paid p ON p.customer_id = c.id ORDER BY p.s DESC;

DELETE FROM sessions WHERE expires_at < now();
