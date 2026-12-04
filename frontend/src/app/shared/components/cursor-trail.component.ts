import { Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';

interface Ponto {
  x: number;
  y: number;
  vida: number;
}

/**
 * Bolinha azul que segue o mouse com suavidade e deixa um rastro que desaparece.
 * Fica numa camada acima do app, sem interceptar cliques. Não roda em telas touch
 * nem para quem pede "reduzir movimento".
 */
@Component({
  selector: 'app-cursor-trail',
  standalone: true,
  template: `<canvas #tela class="fixed inset-0 w-full h-full pointer-events-none z-[9999]" aria-hidden="true"></canvas>`
})
export class CursorTrailComponent implements OnInit, OnDestroy {
  @ViewChild('tela', { static: true }) private readonly tela!: ElementRef<HTMLCanvasElement>;
  private readonly zone = inject(NgZone);

  private ctx!: CanvasRenderingContext2D;
  private largura = 0;
  private altura = 0;
  private dpr = 1;
  private alvo = { x: 0, y: 0 };
  private bola = { x: 0, y: 0 };
  private rastro: Ponto[] = [];
  private visivel = false;
  private sobreControle = false;
  private opacidadeBola = 0;
  private rodando = false;
  private frame = 0;
  private ativo = true;

  private readonly aoMover = (e: MouseEvent) => {
    this.alvo.x = e.clientX;
    this.alvo.y = e.clientY;
    const alvoEl = e.target as Element | null;
    this.sobreControle = Boolean(
      alvoEl?.closest?.('button, a, input, select, textarea, label, [role="button"]')
    );
    if (!this.visivel) {
      this.bola.x = e.clientX;
      this.bola.y = e.clientY;
      this.visivel = true;
    }
    this.iniciar();
  };
  private readonly aoSair = () => {
    this.visivel = false;
    this.iniciar(); // redesenha uma vez para apagar a bolinha
  };
  private readonly aoRedimensionar = () => this.ajustar();

  ngOnInit(): void {
    const semMouse = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (semMouse || reduzir) {
      this.ativo = false;
      this.tela.nativeElement.remove();
      return;
    }
    this.ctx = this.tela.nativeElement.getContext('2d')!;
    this.ajustar();
    // Fora da zona do Angular: movimento do mouse não deve disparar change detection
    this.zone.runOutsideAngular(() => {
      window.addEventListener('mousemove', this.aoMover, { passive: true });
      document.documentElement.addEventListener('mouseleave', this.aoSair);
      window.addEventListener('resize', this.aoRedimensionar);
    });
  }

  ngOnDestroy(): void {
    if (!this.ativo) return;
    cancelAnimationFrame(this.frame);
    window.removeEventListener('mousemove', this.aoMover);
    document.documentElement.removeEventListener('mouseleave', this.aoSair);
    window.removeEventListener('resize', this.aoRedimensionar);
  }

  private ajustar(): void {
    const c = this.tela.nativeElement;
    this.dpr = window.devicePixelRatio || 1;
    this.largura = window.innerWidth;
    this.altura = window.innerHeight;
    c.width = this.largura * this.dpr;
    c.height = this.altura * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private iniciar(): void {
    if (this.rodando) return;
    this.rodando = true;
    this.zone.runOutsideAngular(() => (this.frame = requestAnimationFrame(() => this.desenhar())));
  }

  private desenhar(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.largura, this.altura);

    // A bolinha persegue o mouse (efeito de "arrasto")
    this.bola.x += (this.alvo.x - this.bola.x) * 0.22;
    this.bola.y += (this.alvo.y - this.bola.y) * 0.22;

    if (this.visivel && !this.sobreControle) {
      this.rastro.push({ x: this.bola.x, y: this.bola.y, vida: 1 });
    }

    const opacidadeAlvo = this.visivel && !this.sobreControle ? 1 : 0;
    this.opacidadeBola += (opacidadeAlvo - this.opacidadeBola) * 0.25;
    if (Math.abs(opacidadeAlvo - this.opacidadeBola) < 0.02) {
      this.opacidadeBola = opacidadeAlvo;
    }

    // Rastro: pontos que encolhem e desaparecem
    for (const p of this.rastro) {
      p.vida -= 0.045;
    }
    this.rastro = this.rastro.filter((p) => p.vida > 0);

    for (const p of this.rastro) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + 9 * p.vida, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(59, 130, 246, ${0.28 * p.vida})`;
      ctx.fill();
    }

    if (this.opacidadeBola > 0.01) {
      ctx.beginPath();
      ctx.arc(this.bola.x, this.bola.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(37, 99, 235, ${0.95 * this.opacidadeBola})`;
      ctx.shadowColor = `rgba(37, 99, 235, ${0.6 * this.opacidadeBola})`;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    const parado =
      Math.abs(this.alvo.x - this.bola.x) < 0.3 &&
      Math.abs(this.alvo.y - this.bola.y) < 0.3 &&
      Math.abs(opacidadeAlvo - this.opacidadeBola) < 0.02;
    if (this.rastro.length === 0 && parado) {
      // Nada a desenhar: para o loop até o próximo movimento
      this.rodando = false;
      return;
    }
    this.frame = requestAnimationFrame(() => this.desenhar());
  }
}
