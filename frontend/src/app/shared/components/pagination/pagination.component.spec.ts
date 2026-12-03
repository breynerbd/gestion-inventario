import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  let component: PaginationComponent;
  let fixture: ComponentFixture<PaginationComponent>;

  function setPages(currentPage: number, totalPages: number): void {
    fixture.componentRef.setInput('currentPage', currentPage);
    fixture.componentRef.setInput('totalPages', totalPages);
    fixture.detectChanges();
  }

  function buttons(): NodeListOf<HTMLButtonElement> {
    return fixture.nativeElement.querySelectorAll('button');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaginationComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(PaginationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  [0, 1].forEach(totalPages => {
    it(`debe ocultar los controles cuando hay ${totalPages} páginas`, () => {
      setPages(1, totalPages);

      expect(fixture.nativeElement.querySelector('.pagination-container')).toBeNull();
    });
  });

  it('debe mostrar la página actual y habilitar ambas direcciones', () => {
    setPages(2, 3);

    expect(fixture.nativeElement.textContent).toContain('Página 2 de 3');
    expect(buttons()[0].disabled).toBeFalse();
    expect(buttons()[1].disabled).toBeFalse();
  });

  it('debe deshabilitar anterior en la primera página', () => {
    setPages(1, 3);
    const emitSpy = spyOn(component.pageChange, 'emit');

    buttons()[0].click();

    expect(buttons()[0].disabled).toBeTrue();
    expect(buttons()[1].disabled).toBeFalse();
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe deshabilitar siguiente en la última página', () => {
    setPages(3, 3);
    const emitSpy = spyOn(component.pageChange, 'emit');

    buttons()[1].click();

    expect(buttons()[0].disabled).toBeFalse();
    expect(buttons()[1].disabled).toBeTrue();
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe emitir la página anterior al pulsar el botón', () => {
    setPages(2, 3);
    const emitSpy = spyOn(component.pageChange, 'emit');

    buttons()[0].click();

    expect(emitSpy).toHaveBeenCalledOnceWith(1);
  });

  it('debe emitir la página siguiente al pulsar el botón', () => {
    setPages(2, 3);
    const emitSpy = spyOn(component.pageChange, 'emit');

    buttons()[1].click();

    expect(emitSpy).toHaveBeenCalledOnceWith(3);
  });

  [0, 4].forEach(page => {
    it(`debe rechazar la página fuera de rango ${page}`, () => {
      setPages(2, 3);
      const emitSpy = spyOn(component.pageChange, 'emit');

      component.changePage(page);

      expect(emitSpy).not.toHaveBeenCalled();
    });
  });

  [1, 3].forEach(page => {
    it(`debe aceptar la página límite ${page}`, () => {
      setPages(2, 3);
      const emitSpy = spyOn(component.pageChange, 'emit');

      component.changePage(page);

      expect(emitSpy).toHaveBeenCalledOnceWith(page);
    });
  });
});
