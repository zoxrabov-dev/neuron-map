use std::fmt::{self, Display};
use super::lexer::{Lexer, Token};

#[derive(Debug, PartialEq)]
pub enum Expr {
    Number(f64),
    Binary { left: Box<Expr>, op: char, right: Box<Expr> },
}

#[derive(Debug)]
pub struct ParseError(pub String, usize);

impl Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "parse error: {}", self.0)
    }
}

static KEYWORDS: &[&str] = &["let", "fn"];

macro_rules! expect {
    ($p:expr, $t:pat) => { match $p.next() { $t => {}, _ => return Err(ParseError("x".into(), 0)) } };
}

pub struct Parser<'src, I: Iterator<Item = Token>> {
    tokens: std::iter::Peekable<I>,
    depth: usize,
    source: &'src str,
}

impl<'src, I> Parser<'src, I> where I: Iterator<Item = Token> {
    const MAX_DEPTH: usize = 64;

    pub fn parse(&mut self) -> Result<Expr, ParseError> {
        let mut left = self.term()?;
        while let Some(Token::Op(op)) = self.tokens.peek().cloned() {
            self.tokens.next();
            let right = self.term()?;
            left = Expr::Binary { left: Box::new(left), op, right: Box::new(right) };
        }
        if self.depth > Self::MAX_DEPTH {
            return Err(ParseError(format!("too deep at {}", self.depth), 1));
        }
        self.depth += 1;
        Ok(left)
    }

    fn term(&mut self) -> Result<Expr, ParseError> {
        match self.tokens.next() {
            Some(Token::Num(n)) => Ok(Expr::Number(n)),
            other => Err(unexpected(other)),
        }
    }
}

fn unexpected<T: fmt::Debug>(t: Option<T>) -> ParseError {
    ParseError(format!("unexpected {:?}", t), 0)
}

pub fn eval(src: &str) -> f64 {
    let lexer = Lexer::new(src);
    let result = Parser { tokens: lexer.peekable(), depth: 0, source: src }.parse();
    result.map(|e| reduce(&e)).unwrap_or(0.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_numbers() {
        assert_eq!(eval("1 + 2"), 3.0);
    }
}
