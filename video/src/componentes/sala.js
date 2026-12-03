// Sala de aula da cena 1 (e da cena 12, quando o Matheus volta): quadro com a matéria em giz,
// cadeira, o lugar do aluno ([data-ator], entre o encosto e a carteira) e a carteira na frente.
// O quadro ocupa (150, 110) a (1010, 480); o giz fica em [data-giz] (a cena 12 apaga e escreve).
export const QUADRO = { x: 150, y: 110, l: 860, a: 370 };

export function htmlSala() {
  return `
        <!-- Quadro com a matéria (giz) -->
        <div data-quadro style="position:absolute;left:150px;top:110px;width:860px;height:370px;border-radius:14px;
                    background:#123A63;box-shadow:inset 0 0 0 10px #17406E">
          <div data-giz>
          <div style="position:absolute;left:52px;top:44px;font-size:42px;font-weight:600;color:rgba(255,255,255,.62)">Física Experimental</div>
          <div class="destaque" style="position:absolute;left:52px;top:118px;font-size:64px;font-style:italic;color:rgba(255,255,255,.42)">v = Δs / Δt</div>
          <svg style="position:absolute;left:56px;top:200px" width="320" height="150" viewBox="0 0 320 180">
            <path d="M10 170 L10 10 M10 170 L310 170" stroke="rgba(255,255,255,.4)" stroke-width="5" fill="none" stroke-linecap="round"/>
            <path d="M14 160 C 90 150 150 90 300 24" stroke="rgba(255,255,255,.5)" stroke-width="5" fill="none" stroke-linecap="round"/>
          </svg>
          </div>
        </div>

        <!-- Cadeira (encosto fica atrás do Matheus) -->
        <div style="position:absolute;left:672px;top:548px;width:216px;height:120px;border-radius:18px;background:#56677F;
                    box-shadow:inset 0 -14px 0 #46566C"></div>
        <div style="position:absolute;left:700px;top:660px;width:16px;height:60px;background:#46566C"></div>
        <div style="position:absolute;left:844px;top:660px;width:16px;height:60px;background:#46566C"></div>
        <div data-ator></div>
        <!-- Carteira (na frente dele) -->
        <div style="position:absolute;left:548px;top:676px;width:464px;height:34px;border-radius:10px;background:#C8D3E2;
                    box-shadow:inset 0 -8px 0 #9FB0C8"></div>
        <div style="position:absolute;left:590px;top:708px;width:380px;height:176px;background:#7F93AF;border-radius:0 0 8px 8px"></div>
        <div style="position:absolute;left:606px;top:880px;width:20px;height:24px;background:#3B4A63"></div>
        <div style="position:absolute;left:934px;top:880px;width:20px;height:24px;background:#3B4A63"></div>
        <div style="position:absolute;left:560px;top:888px;width:440px;height:16px;border-radius:8px;background:rgba(0,0,0,.25)"></div>

`;
}
