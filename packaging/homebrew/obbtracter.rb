cask "obbtracter" do
  version "0.0.1"
  sha256 "34ba307be2fdcd7f93fc00877b815353c85ec7dd29e90c210516d93cc777d83f"

  url "https://github.com/tinyjettyapps/obbtracter/releases/download/v#{version}/Obbtracter_#{version}_aarch64.dmg"
  name "Obbtracter"
  desc "Browse, preview and extract OBB, APK, zip and 7z archives"
  homepage "https://github.com/tinyjettyapps/obbtracter"

  depends_on arch: :arm64

  app "Obbtracter.app"

  zap trash: [
    "~/Library/Application Support/app.tinyjetty.obbtracter",
    "~/Library/Caches/app.tinyjetty.obbtracter",
    "~/Library/Saved Application State/app.tinyjetty.obbtracter.savedState",
    "~/Library/WebKit/app.tinyjetty.obbtracter",
  ]
end
