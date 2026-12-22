import { Component, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AppContextService } from '../../../../core/services/app-context.service';
import { ReceiptDetailDialogComponent } from '../../components/receipt-detail-dialog/receipt-detail-dialog.component';
import { SaleRegisterComponent } from '../../components/sale-register/sale-register.component';
import { SalesReceipt } from '../../models/venta.model';

// Página del módulo Ventas para emisión rápida de boletas y facturas (POS)
@Component({
  selector: 'app-nueva-venta-page',
  imports: [SaleRegisterComponent, ReceiptDetailDialogComponent],
  templateUrl: './nueva-venta.page.html',
})
export class NuevaVentaPage {
  protected readonly appContext = inject(AppContextService);
  private readonly router = inject(Router);
  protected readonly receiptDialog = viewChild(ReceiptDetailDialogComponent);
  protected readonly selectedReceipt = signal<SalesReceipt | null>(null);

  protected openReceiptDetail(receipt: SalesReceipt): void {
    this.selectedReceipt.set(receipt);
    setTimeout(() => this.receiptDialog()?.open(), 0);
  }

  protected goToInvoices(): void {
    void this.router.navigateByUrl('/ventas');
  }
}
