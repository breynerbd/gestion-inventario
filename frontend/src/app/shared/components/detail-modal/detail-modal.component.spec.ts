import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DetailModalComponent } from './detail-modal.component';
import { DetailField } from '../../models/detail-field';

describe('DetailModalComponent', () => {
  let component: DetailModalComponent;
  let fixture: ComponentFixture<DetailModalComponent>;

  function openModal(fields: DetailField[] = []): void {
    fixture.componentRef.setInput('fields', fields);
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailModalComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DetailModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente y mantenerlo oculto inicialmente', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    expect(fixture.nativeElement.querySelector('.detail-modal-overlay')).toBeNull();
  });

  it('debe mostrar el título y los atributos del diálogo', () => {
    fixture.componentRef.setInput('title', 'Detalle del producto');
    openModal();

    const dialog: HTMLDialogElement =
      fixture.nativeElement.querySelector('dialog');

    expect(dialog.open).toBeTrue();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Detalle del producto');
    expect(dialog.querySelector('h2')?.textContent).toBe('Detalle del producto');
  });

  it('debe mostrar las etiquetas y los valores recibidos', () => {
    openModal([
      { label: 'Producto', value: 'Leche' },
      { label: 'Stock actual', value: 12 }
    ]);

    const fields: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('.detail-field');

    expect(fields.length).toHaveSize(2);
    expect(fields[0].querySelector('.detail-field-label')?.textContent).toContain('Producto');
    expect(fields[0].querySelector('.detail-field-value')?.textContent).toContain('Leche');
    expect(fields[1].querySelector('.detail-field-value')?.textContent).toContain('12');
  });

  [null, undefined].forEach(value => {
    it(`debe mostrar un guion cuando el valor es ${value}`, () => {
      openModal([{ label: 'Descripción', value }]);

      const element: HTMLElement =
        fixture.nativeElement.querySelector('.detail-field-value');

      expect(element.textContent?.trim()).toBe('—');
    });
  });

  it('debe conservar el cero como un valor válido', () => {
    openModal([{ label: 'Stock actual', value: 0 }]);

    const element: HTMLElement =
      fixture.nativeElement.querySelector('.detail-field-value');

    expect(element.textContent?.trim()).toBe('0');
  });

  it('debe conservar una cadena vacía sin reemplazarla por un guion', () => {
    openModal([{ label: 'Observación', value: '' }]);

    const element: HTMLElement =
      fixture.nativeElement.querySelector('.detail-field-value');

    expect(element.textContent?.trim()).toBe('');
  });

  it('debe ampliar los campos de descripción motivo y dirección', () => {
    openModal([
      { label: 'Descripción', value: 'Leche en caja' },
      { label: 'Motivo', value: 'Ingreso de inventario' },
      { label: 'Dirección', value: 'Zona uno' }
    ]);

    const fields: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('.detail-field');

    expect(fields.length).toHaveSize(3);

    fields.forEach(field => {
      expect(field.classList.contains('full-width')).toBeTrue();
    });
  });

  it('debe mantener el ancho normal para los demás campos', () => {
    openModal([{ label: 'Producto', value: 'Leche' }]);

    const field: HTMLElement =
      fixture.nativeElement.querySelector('.detail-field');

    expect(field.classList.contains('full-width')).toBeFalse();
  });

  it('debe emitir el cierre al pulsar la equis', () => {
    openModal();
    const emitSpy = spyOn(component.closed, 'emit');

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.close-button');

    button.click();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe emitir el cierre al pulsar el fondo', () => {
    openModal();
    const emitSpy = spyOn(component.closed, 'emit');

    const backdrop: HTMLButtonElement =
      fixture.nativeElement.querySelector('.detail-modal-backdrop');

    backdrop.click();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe emitir el cierre al pulsar Escape', () => {
    openModal();
    const emitSpy = spyOn(component.closed, 'emit');

    const dialog: HTMLDialogElement =
      fixture.nativeElement.querySelector('dialog');

    dialog.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true
    }));

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe permitir pulsar el contenido sin cerrar el modal', () => {
    openModal([{ label: 'Producto', value: 'Leche' }]);
    const emitSpy = spyOn(component.closed, 'emit');

    const content: HTMLElement =
      fixture.nativeElement.querySelector('.detail-modal-content');

    content.click();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe ocultarse cuando el componente padre cambia visible a falso', () => {
    openModal([{ label: 'Producto', value: 'Leche' }]);
    expect(fixture.nativeElement.querySelector('dialog')).not.toBeNull();

    fixture.componentRef.setInput('visible', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    expect(fixture.nativeElement.querySelector('.detail-modal-overlay')).toBeNull();
  });
});
